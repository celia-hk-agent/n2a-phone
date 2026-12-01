import type { CalendarEvent } from '../../shared/calendarTypes';
import type { WeatherStateV1 } from '../../apps/Weather/utils/weatherStore';
import * as TimeService from '../TimeService';

export type WeatherCondition='sunny'|'partlyCloudy'|'cloudy'|'rain'|'thunder'|'snow'|'fog'|'haze'|'wind'|'unknown';
export function weatherCondition(text: string): WeatherCondition {
  const s=text.toLowerCase();
  if (/雷|thunder/.test(s)) return 'thunder';
  if (/雪|冰|snow|sleet|ice/.test(s)) return 'snow';
  if (/雨|rain|drizzle|shower/.test(s)) return 'rain';
  if (/霾|haze/.test(s)) return 'haze';
  if (/雾|fog|mist/.test(s)) return 'fog';
  if (/风|wind/.test(s)) return 'wind';
  if (/多云|少云|partly|mostly clear/.test(s)) return 'partlyCloudy';
  if (/阴|cloud|overcast/.test(s)) return 'cloudy';
  if (/晴|sun|clear/.test(s)) return 'sunny';
  return 'unknown';
}
export function numericWeather(value: unknown): number | null {
  if (typeof value!=='number' && typeof value!=='string') return null;
  if (String(value).trim()==='') return null;
  const n=Number(value);return Number.isFinite(n)?n:null;
}
export function readWeather(state: WeatherStateV1 | undefined, now: number) {
  const id=state?.selectedCityId;
  const entry=id?state?.bundlesByCityId?.[id]:undefined;
  const current=entry?.bundle?.now;
  const temp=numericWeather(current?.temp);
  if (!current || temp===null) return null;
  const unit=state?.settings?.tempUnit==='fahrenheit'?'F':'C';
  const convert=(n:number|null)=>n===null?null:Math.round(unit==='F'?n*9/5+32:n);
  const updatedAt=numericWeather(entry?.updatedAt);
  const validTime=updatedAt!==null && updatedAt>0 && updatedAt<=now+300000 ? updatedAt : null;
  const today=TimeService.fromTimestamp(now);
  const key=`${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
  const daily=entry?.bundle.daily?.find(day=>day.fxDate===key);
  return {
    cityId:id, city: id==='located'?entry?.locationName:state?.savedCities?.find(c=>c.id===id)?.name,
    temp:convert(temp)!,unit,condition:weatherCondition(current.text??''),text:current.text??'',
    high:convert(numericWeather(daily?.tempMax)),
    low:convert(numericWeather(daily?.tempMin)),
    updatedAt:validTime,stale:validTime===null || now-validTime>3*60*60*1000 || TimeService.fromTimestamp(validTime).toDateString()!==today.toDateString(),
  };
}
export function upcomingEvents(events: CalendarEvent[] | undefined, now:number): CalendarEvent[] | null {
  if (!Array.isArray(events)) return null;
  const end=TimeService.fromTimestamp(now);end.setHours(0,0,0,0);end.setDate(end.getDate()+7);
  return events.filter(e=>Number.isFinite(e.startTs)&&Number.isFinite(e.endTs)&&e.endTs>now&&e.endTs>=e.startTs&&e.startTs<end.getTime())
    .slice().sort((a,b)=>a.startTs-b.startTs||a.id.localeCompare(b.id));
}
export const LEGACY_WEATHER_WIDGET='b8006e83-c497-4642-9815-f674b82842b0';
export const LEGACY_DECORATION_WIDGET='5a6b76c4-cefa-45d7-8f2d-e39d3c4639f5';
export function modernWidgetKind(item:{widgetType:string;widgetId?:string}):'clock'|'weather'|'calendar'|'wmr' {
  if (item.widgetType==='wmr' && item.widgetId===LEGACY_WEATHER_WIDGET) return 'weather';
  if (item.widgetType==='wmr' && item.widgetId===LEGACY_DECORATION_WIDGET) return 'calendar';
  return item.widgetType as 'clock'|'weather'|'calendar'|'wmr';
}
