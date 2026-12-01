import { supabase } from './supabase'
import { uid } from './id'

// One API, two back-ends: Supabase (signed-in users) or browser storage (guest / demo mode).
const LS = 'planner:designs'
const read = () => {
  try { return JSON.parse(localStorage.getItem(LS) || '[]') } catch { return [] }
}
const write = (list) => localStorage.setItem(LS, JSON.stringify(list))

function localApi() {
  return {
    cloud: false,
    async list() { return read().sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || '')) },
    async get(id) {
      const d = read().find((x) => x.id === id)
      if (!d) throw new Error('Design not found')
      return d
    },
    async create({ name, data, thumbnail }) {
      const now = new Date().toISOString()
      const d = { id: uid(), name, data, thumbnail: thumbnail || null, is_shared: false, share_id: null, created_at: now, updated_at: now }
      write([d, ...read()])
      return d
    },
    async save(id, { name, data, thumbnail }) {
      const list = read().map((d) => (d.id === id ? { ...d, name, data, thumbnail: thumbnail ?? d.thumbnail, updated_at: new Date().toISOString() } : d))
      write(list)
    },
    async remove(id) { write(read().filter((d) => d.id !== id)) },
    async share() { throw new Error('Sharing needs a signed-in account (guest designs stay in this browser).') },
    async unshare() {},
    async getShared() { throw new Error('Shared designs need the cloud back-end.') },
  }
}

function cloudApi(user) {
  const T = 'designs'
  return {
    cloud: true,
    async list() {
      const { data, error } = await supabase.from(T).select('id,name,thumbnail,is_shared,share_id,updated_at,data').order('updated_at', { ascending: false })
      if (error) throw error
      return data
    },
    async get(id) {
      const { data, error } = await supabase.from(T).select('*').eq('id', id).single()
      if (error) throw error
      return data
    },
    async create({ name, data, thumbnail }) {
      const { data: row, error } = await supabase.from(T).insert({ user_id: user.id, name, data, thumbnail: thumbnail || null }).select().single()
      if (error) throw error
      return row
    },
    async save(id, { name, data, thumbnail }) {
      const patch = { name, data }
      if (thumbnail) patch.thumbnail = thumbnail
      const { error } = await supabase.from(T).update(patch).eq('id', id)
      if (error) throw error
    },
    async remove(id) {
      const { error } = await supabase.from(T).delete().eq('id', id)
      if (error) throw error
    },
    async share(id) {
      const { data, error } = await supabase.from(T).update({ is_shared: true }).eq('id', id).select('share_id').single()
      if (error) throw error
      return data.share_id
    },
    async unshare(id) {
      const { error } = await supabase.from(T).update({ is_shared: false }).eq('id', id)
      if (error) throw error
    },
    async getShared(shareId) {
      const { data, error } = await supabase.rpc('get_shared_design', { p_share_id: shareId })
      if (error) throw error
      const row = Array.isArray(data) ? data[0] : data
      if (!row) throw new Error('This shared design does not exist or sharing was turned off.')
      return row
    },
  }
}

export const getApi = (user) => (user && supabase ? cloudApi(user) : localApi())

// Anonymous visitors can still open shared links.
export const sharedApi = () => (supabase ? cloudApi(null) : localApi())
