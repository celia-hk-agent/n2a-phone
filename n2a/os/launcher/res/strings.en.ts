import type { strings } from './strings';
export const stringsEn: Partial<Record<keyof typeof strings,string>> = {
  clock:'Clock',weather:'Weather',calendar:'Schedule',widgets:'Widgets',add:'Add',
  openClock:'Open Clock',openWeather:'Open Weather',openCalendar:'Open Calendar',
  currentLocation:'Current Location',
  noWeather:'Weather unavailable',viewWeather:'Open Weather',high:'H',low:'L',
  previousWeather:'Last weather',updated:'Updated',unknownUpdate:'Update time unknown',
  unavailableCalendar:'View your schedule',noEvents:'Nothing coming up',noEventsHint:'A little time for yourself',
  today:'Today',tomorrow:'Tomorrow',allDay:'All day',inProgress:'In progress',
  next:'Up next',moreEvents:'{count} more',sunny:'Clear',partlyCloudy:'Partly cloudy',cloudy:'Overcast',rain:'Rain',thunder:'Thunderstorms',snow:'Snow',fog:'Fog',haze:'Haze',wind:'Windy',unknown:'',
};
