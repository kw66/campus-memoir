// The home page only offers current maps. Other base maps and markers stay in their original save slots.
const STORY_CAMPUSES=[USTC_WORLD,CAMPUS_PLANS.find(c=>c.key==="jimei")];
function legacyTheme() {
  return ({"walk-ustc-east-v1":"ginkgo","walk-whu-sakura-v1":"sakura","walk-xmu-siming-v1":"lagoon"})[getSelectedSchool()?.officialId] || "";
}
function storyCampus(school=getSelectedSchool()) {
  return campusBlueprint(school);
}

function usesGameMap(school=getSelectedSchool()) {
  return !school?.editedBase && ((school?.officialId||school?.layoutKey)==="pocket-v1" || !!storyCampus(school));
}

function campusVignette(c) {
  const spring=c.theme==="track", coast=c.theme==="egret";
  const roof=spring?"#307666":coast?"#c65532":"#945039";
  const fill=spring?"#f4b8c6":coast?"#65b189":"#fab640";
  const canopy=(x,y,r)=>'<path d="M'+x+' '+y+'v13" stroke="#776143" stroke-width="2"/><circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/><circle cx="'+(x+2)+'" cy="'+(y-2)+'" r="'+r*.66+'" fill="#fff7d366"/>';
  const clock='<rect x="29" y="13" width="17" height="29" fill="#b35d34"/><path d="M26 14 38 4l11 10z" fill="#2b665a"/><circle cx="37.5" cy="22" r="5" fill="#fff2c6"/><path d="M37.5 18v4h3" stroke="#624c3c" stroke-width="1.4" fill="none"/>';
  const hall='<path d="M19 24h38v17H19zM28 13h19v10H28z" fill="#ffedb8"/><path d="M15 26l10-8h25l11 8zm9-11 13-10 15 10z" fill="'+roof+'"/><path d="M25 28v12m6-12v12m13-12v12m6-12v12" stroke="'+roof+'" stroke-width="2.5"/><path d="M34 40v-7a4 4 0 0 1 8 0v7z" fill="#385e5e"/>';
  const art='<path d="M15 26h47v15H15z" fill="#e89659"/><path d="M14 24h49v4H14z" fill="#f7e5b1"/><path d="M20 30v8m5-8v8m25-8v8m5-8v8" stroke="#447473" stroke-width="2.5"/>'+clock;
  return '<svg viewBox="0 0 76 55" class="stamp-art" aria-hidden="true"><path fill="'+(["#b3d9df","#f8da94","#cee2b1","#fad7cf","#b3e1df"][c.art] || "#c8e0be")+'" d="M5 43a33 34 0 0 1 66 0z"/><circle cx="23" cy="16" r="8" fill="#fff1b6"/><path d="M50 9l5 2 4-4m-1 9 4 1 4-3" stroke="#557274" fill="none" stroke-linecap="round"/><ellipse cx="38" cy="43" rx="37" ry="6" fill="#85aa64"/>'+(coast||spring||c.key==="west"?hall:art)+canopy(13,29,9)+canopy(61,30,9)+canopy(68,36,6)+'<ellipse cx="39" cy="47" rx="26" ry="4" fill="'+(spring?"#f3cdbc":"#5caeab")+'"/><path d="M19 47h10m14 1h8m-11-3h7" stroke="#fff8ce" stroke-width="1.3" stroke-linecap="round"/></svg>';
}
