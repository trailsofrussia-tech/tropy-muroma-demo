const paths={
 moon:'M21 13a9 9 0 1 1-10-10 8 8 0 0 0 10 10ZM17 3v6m-3-3h6',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M4.6 4.6l1.5 1.5m11.8 11.8 1.5 1.5M4.6 19.4l1.5-1.5M17.9 6.1l1.5-1.5',
 play:'M7 4L20 12 7 20Z',pause:'M8 5v14M16 5v14',
 forward:'M4 12h16m-7-7 7 7-7 7',
 size:'M2 19l5-14h2l5 14M4 14h8m3-4q6-2 6 3v6m0-4q-7-2-6 2 1 4 6 0',
 compass:'M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0ZM17 7l-3 7-7 3 3-7Z',

 map:'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3z M9 2v17 M15 5v17',
 routes:'M7 6H5a3 3 0 0 0 0 6h13a3 3 0 0 1 0 6h-3 M15 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M13 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M18 3v6m-3-3h6',
 book:'M12 6Q8 2 2 4v15q5-2 10 1 5-3 10-1V4q-6-2-10 2v14',
 journal:'M6 3h12a2 2 0 0 1 2 2v16H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm-2 14h16M8 3v14m4-14v8l2-2 2 2V3',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 5.5 5 5',
 menu:'M3 5h18M3 12h18M3 19h12',plus:'M4 12h16M12 4v16',minus:'M4 12h16',close:'M5 5l14 14M19 5 5 19',back:'M15 5l-7 7 7 7',more:'M9 5l7 7-7 7',
 locate:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM2 12h3m14 0h3M12 2v3m0 14v3 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
 fit:'M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M9 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
 gps:'M3 10 21 3l-7 18-3-8-8-3Z',pin:'M12 22S4.5 15 4.5 9.5a7.5 7.5 0 0 1 15 0C19.5 15 12 22 12 22ZM15 9.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
 check:'M4 13l5 5 11-12',star:'M12 2l3.1 6.4 7 .9-5.1 5 1.3 7-6.3-3.4-6.3 3.4 1.3-7-5-5 7-.9Z',
 heart:'M12 21S2 14 2 8.5a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3C22 14 12 21 12 21Z',
 bookmark:'M6 3h12v18l-6-4-6 4z',note:'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4M3 22h18',
 headphone:'M3 18v-6a9 9 0 1 1 18 0v6M3 13h5v8H5q-2 0-2-3ZM21 13h-5v8h3q2 0 2-3Z',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
 hint:'M9 17c0-3-4-4-4-8a7 7 0 0 1 14 0c0 4-4 5-4 8ZM10 21h4',
 info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v6M12 7v.3',
 award:'M18 9a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM8 14l-2 8 6-3 6 3-2-8M12 7v4M10 9h4',
 layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 save:'M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5',repeat:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
 gallery:'M2 9l10-6 10 6ZM3 21h18M5 18V11m5 7v-7m4 7v-7m5 7v-7',
 couple:'M7 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8ZM17 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8ZM1 21v-3q6-8 12 0v3M12 17q5-7 11 1v3',
 spring:'M12 2Q5 10 5 14a7 7 0 0 0 14 0Q19 10 12 2ZM9 15l2 2',
 slope:'M2 20h6v-5h5v-5h5V5h4',square:'M12 2 2 12l10 10 10-10zM12 8l-4 4 4 4 4-4z',
 sword:'M3 21l6-6m-4-4 8 8M7 13l9-10 5-1-1 5-9 10',
 tree:'M12 2 5 11h3l-5 7h18l-5-7h3zM12 18v4',
 statue:'M7 21h10M9 18h6M7 15l-1-4 4-2a4 4 0 1 1 4 0l4 2-1 4z',
 bread:'M5 12V9a7 7 0 0 1 14 0v3M12 21a10 5 0 1 1 0-10 10 5 0 1 1 0 10ZM7 15l2 1m3-2 2 1',
 flag:'M5 22V3q4-2 7 0t7 0v10q-4 2-7 0t-7 0',down:'M5 9l7 7 7-7',up:'M5 15l7-7 7 7',
 walk:'M15 4a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 1 1 3.2 0M5 12l2-4 5-1 4 5 4 1M12 7l-2 7-5 7m5-7 5 2 2 6'
}
function icon(name){
 if(name==='openStage')return '<svg class="icon ring27" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" stroke-width="2"/></svg>'
 return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="'+(paths[name]||paths.pin)+'"/></svg>'}
function art(i){return typeof i==='number'?'<span aria-hidden="true" class="art a'+i+'" style="background-position:'+i%3*50+'% '+Math.floor(i/3)*50+'%"></span>':'<span class="stamp">'+icon(i)+'</span>'}
