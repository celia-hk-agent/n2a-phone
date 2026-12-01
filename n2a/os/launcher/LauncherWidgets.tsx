import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import { ChevronRight } from 'lucide-react';
import { getStore } from '../createAppStore';
import { useSystemTime } from '../hooks/useSystemTime';
import * as TimeService from '../TimeService';
import { useLocale } from '../locale';
import { useAppStrings } from '../useAppStrings';
import { strings } from './res/strings';
import { stringsEn } from './res/strings.en';
import { WEATHER_CITY_NAME_MAP } from './res/cities';
import { readWeather, upcomingEvents, type WeatherCondition } from './widgetData';
import type { WeatherStateV1 } from '../../apps/Weather/utils/weatherStore';
import type { CalendarEvent } from '../../shared/calendarTypes';
import sunny from '../assets/weather-icons/ICt_Sunny.png';
import partly from '../assets/weather-icons/ICt_PartlySunny.png';
import cloudy from '../assets/weather-icons/ICt_Cloudy.png';
import rain from '../assets/weather-icons/ICt_Rain.png';
import thunder from '../assets/weather-icons/ICt_ThunderBolt.png';
import snow from '../assets/weather-icons/ICt_Snow.png';
import fog from '../assets/weather-icons/ICt_Fog.png';
import haze from '../assets/weather-icons/ICt_Haze.png';
import wind from '../assets/weather-icons/ICt_Wind.png';
import night from '../assets/weather-icons/ICt_ClearNight.png';
import partlyNight from '../assets/weather-icons/ICt_PartlyCloudyNight.png';
import './widgets.css';

const weatherImages:Partial<Record<WeatherCondition,string>>={sunny,partlyCloudy:partly,cloudy,rain,thunder,snow,fog,haze,wind};
const noSubscribe=()=>()=>{};
const unavailable=()=>undefined;
function useStoreSnapshot<T,>(id:string):T|undefined {
  const store=getStore(id);
  return useSyncExternalStore(store?store.subscribe:noSubscribe,store?store.getState:unavailable) as T|undefined;
}
type WidgetProps={onClick:()=>void;onLongPress?:(anchorEl:HTMLElement)=>void};
function WidgetButton({children,onClick,onLongPress,label,kind}:{children:React.ReactNode;label:string;kind:string}&WidgetProps) {
  const ref=useRef<HTMLButtonElement>(null);
  const timer=useRef<number|null>(null),origin=useRef<{x:number;y:number}|null>(null),suppress=useRef(false);
  const clear=()=>{if(timer.current!==null)window.clearTimeout(timer.current);timer.current=null;origin.current=null;};
  useEffect(()=>()=>clear(),[]);
  return <button ref={ref} type="button" aria-label={label} data-launcher-widget={kind} className={`launcher-widget launcher-widget--${kind}`} style={{touchAction:onLongPress?'pan-x':undefined}}
    onPointerDown={e=>{if(!onLongPress||e.button!==0)return;clear();suppress.current=false;origin.current={x:e.clientX,y:e.clientY};timer.current=window.setTimeout(()=>{timer.current=null;suppress.current=true;if(ref.current)onLongPress(ref.current);},420);}}
    onPointerMove={e=>{if(origin.current&&Math.hypot(e.clientX-origin.current.x,e.clientY-origin.current.y)>10)clear();}}
    onPointerUp={clear} onPointerCancel={clear} onPointerLeave={clear} onContextMenu={e=>e.preventDefault()}
    onClick={e=>{if(suppress.current){suppress.current=false;e.preventDefault();e.stopPropagation();return;}onClick();}}>{children}</button>;
}
export function LauncherClockWidget(props:WidgetProps){
  const now=useSystemTime(),locale=useLocale(),s=useAppStrings(strings,stringsEn);
  const date=TimeService.fromTimestamp(now),lang=locale==='en'?'en-US':'zh-CN';
  return <WidgetButton {...props} kind="clock" label={s.openClock}>
    <span className="launcher-clock-time">{date.toLocaleTimeString(lang,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}</span>
    <span className="launcher-clock-date">{date.toLocaleDateString(lang,{month:'long',day:'numeric',weekday:'long'})}</span>
  </WidgetButton>;
}
export function LauncherWeatherWidget(props:WidgetProps){
  const now=useSystemTime(),locale=useLocale(),s=useAppStrings(strings,stringsEn);
  const raw=useStoreSnapshot<WeatherStateV1>('weather'),weather=readWeather(raw,now),date=TimeService.fromTimestamp(now);
  const isNight=date.getHours()<6||date.getHours()>=19;
  const icon=weather?(isNight&&weather.condition==='sunny'?night:isNight&&weather.condition==='partlyCloudy'?partlyNight:weatherImages[weather.condition]):undefined;
  const city=locale==='en'&&weather?.cityId ? (weather.cityId==='located'?s.currentLocation:WEATHER_CITY_NAME_MAP[weather.cityId]?.en || (/^[A-Za-z0-9 .,/-]+$/.test(weather.city||'')?weather.city:weather.cityId.replace(/[_-]/g,' '))) : weather?.city || s.weather;
  const condition=weather?(locale==='en'?s[weather.condition]:weather.text||s[weather.condition]):s.noWeather;
  return <WidgetButton {...props} kind="weather" label={s.openWeather}>
    <span className="launcher-widget-eyebrow">{city}</span>
    <div className="launcher-weather-current"><span className="launcher-weather-temperature">{weather?`${weather.temp}°${weather.unit==='F'?'F':''}`:'—°'}</span>{icon&&<img className="launcher-weather-symbol" src={icon} alt={condition}/>}</div>
    <span className="launcher-widget-condition">{condition}</span>
    {weather?<>
      <span className="launcher-widget-secondary">{weather.high!==null?`${s.high} ${weather.high}°`:''}{weather.low!==null?`  ${s.low} ${weather.low}°`:''}</span>
      <span className={'launcher-widget-footnote'+(weather.stale?' is-stale':'')}>{weather.updatedAt?`${weather.stale?s.previousWeather:s.updated} ${TimeService.fromTimestamp(weather.updatedAt).toLocaleTimeString(locale==='en'?'en-US':'zh-CN',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}`:s.unknownUpdate}</span>
    </>:<span className="launcher-widget-link">{s.viewWeather}<ChevronRight size={13}/></span>}
  </WidgetButton>;
}
export function LauncherCalendarWidget(props:WidgetProps){
  const now=useSystemTime(),locale=useLocale(),s=useAppStrings(strings,stringsEn),lang=locale==='en'?'en-US':'zh-CN';
  const date=TimeService.fromTimestamp(now),raw=useStoreSnapshot<{events:CalendarEvent[]}>('calendar');
  const events=upcomingEvents(raw?.events,now),next=events?.[0];
  const tomorrow=TimeService.fromTimestamp(now);tomorrow.setDate(tomorrow.getDate()+1);
  const eventDate=next?TimeService.fromTimestamp(next.startTs):undefined;
  const when=eventDate?(eventDate.toDateString()===date.toDateString()?s.today:eventDate.toDateString()===tomorrow.toDateString()?s.tomorrow:eventDate.toLocaleDateString(lang,{month:'numeric',day:'numeric'})):'';
  const timing=next?(next.allDay?s.allDay:next.startTs<=now?s.inProgress:eventDate!.toLocaleTimeString(lang,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})):'';
  return <WidgetButton {...props} kind="calendar" label={s.openCalendar}>
    <div className="launcher-calendar-heading"><span className="launcher-widget-eyebrow">{date.toLocaleDateString(lang,{weekday:'long'})}</span><span className="launcher-widget-secondary">{events&&events.length>1?s.moreEvents.replace('{count}',String(events.length-1)):s.calendar}</span></div>
    <span className="launcher-calendar-date">{date.getDate()}</span>
    {next?<div className="launcher-calendar-event"><span className="launcher-event-time">{when} {timing}</span><span className="launcher-event-title">{next.title}</span></div>:<span className="launcher-calendar-empty">{events?s.noEvents:s.unavailableCalendar}</span>}
  </WidgetButton>;
}
