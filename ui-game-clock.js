const englishMonths = ['Bara-zag-gar','Gu-si-su','Sig-ga','Shu-numun','Ne-ne-gar','Kin-Inanna','Du-ku','Apin-du-a','Gan-gan-e','Ab-e','Ziz-a','She-sag-ku'];
const englishSeasons = ['Spring','Summer','Autumn','Winter'];
const englishPeriods = {Ночь:'Night',Рассвет:'Dawn',День:'Day',Закат:'Dusk'};

export function gameClockLabels(calendar, clock, time, language) {
 const english = language === 'en';
 const month = english ? englishMonths[calendar.month] : calendar.monthName;
 const season = english ? englishSeasons[calendar.season] : calendar.seasonName;
 const period = english ? englishPeriods[clock.label] : clock.label;
 const day = english ? 'day' : 'день';
 return {
  date: `${english ? 'Year' : 'Год'} ${calendar.year} · ${season} · ${month}`,
  cycle: `${clock.night>.5?'☾':'☀'} ${period} · ${time}\n${month} · ${day} ${calendar.day}`,
  accessibleCycle: `${period} ${time}. ${month}, ${day} ${calendar.day}.`,
 };
}

export function divineNameLabel(name, language) {
 if (language !== 'en') return name;
 return new Map([
  ['Покровитель долины', 'Patron of the Valley'],
  ['Безымянный дух', 'Nameless Spirit'],
 ]).get(name) ?? name;
}
