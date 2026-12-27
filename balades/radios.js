// Radios proposées : le nom, ce qu'on y entend, le site, et les lieux auxquels elle répond (vide : partout)
export const RADIOS=[['paradise','Radio Paradise','Californie : rock et musiques du monde choisis à la main, sans publicité','https://radioparadise.com',['sf','yosemite','sedona','canyon','vegas']],
['fip','FIP','Paris : programmation éclectique','https://www.radiofrance.fr/fip',['paris','sanary','cervin','iles','foret','cite','planete']],
['wqxr','WQXR','New York : classique','https://www.wqxr.org',['village','brooklyn','highline','park','downtown','midtown','harlem']],
['soma','SomaFM','San Francisco : une trentaine de chaînes, financée par les auditeurs','https://somafm.com',['sf','planete','cite']],
['abc','ABC Jazz','Sydney : jazz','https://www.abc.net.au/jazz',['sydney']],
['wdna','WDNA','Miami : jazz et musiques latines','https://wdna.org',['miami','rio']],
['p8','DR P8 Jazz','Copenhague : jazz','https://www.dr.dk/lyd/p8jazz',['cph']],
['rai','Rai Radio 3','Italie : culture et classique','https://www.raiplaysound.it/radio3',['rome','venise','terre']],
['ruv','RÚV Rás 1','Islande : culture et musique','https://www.ruv.is',['islande']],
['nrk','NRK','Norvège : jazz, classique et folk','https://radio.nrk.no',['fjord']]];
export const radiosDuLieu=id=>[...RADIOS].sort((a,b)=>b[4].includes(id)-a[4].includes(id));
