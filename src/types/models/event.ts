// models/event.ts
import {Tables, TablesInsert, TablesUpdate} from '../database'

export type Event = Tables<'evt_data'>
export type EventInsert = Omit<TablesInsert<'evt_data'>, 'img'> & { img?: string | null }
export type EventUpdate = Omit<TablesUpdate<'evt_data'>, 'img'> & { img?: string | null }
export type EventWithRegistration = Event & { is_registered?: boolean }
