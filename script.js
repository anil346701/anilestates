// ===== EDIT HERE: add your projects and videos =====
var AREAS=["PM Palem","Madhurawada","Gajuwaka","MVP Colony","Seethammadhara","Yendada","Pendurthi","Anakapalle","Bheemunipatnam","Dwaraka Nagar","Rushikonda"];
var PROJECTS=[
 {name:"Royal Palms Executive Apartments",area:"Madhurawada",type:"Residential",icon:"🏢",c:"#b71c1c,#ff6a5c"},
 {name:"Imperial Villa Community",area:"Rushikonda",type:"Residential",icon:"🏡",c:"#37474f,#78909c"}
];
var VIDEOS=[
 {t:"Royal Palms Walkthrough",u:"https://www.youtube.com/",c:"#b71c1c,#ff6a5c"},
 {t:"Imperial Villas Tour",u:"https://www.youtube.com/",c:"#37474f,#78909c"},
 {t:"Open Plots Site Visit",u:"https://www.youtube.com/",c:"#1b5e20,#66bb6a"}
];
var TYPES=["All","Residential","Commercial","Open Plots"];
// ===================================================
var area="All",type="All",$=function(i){return document.getElementById(i)};
function opts(sel,first){sel.innerHTML=(first?'<option value="All">'+first+'</option>':'')+AREAS.map(function(a){return'<option>'+a+'</option>'}).join('')}
opts($("area"),"All Areas in Visakhapatnam");opts($("ar"));
function draw(){
 var l=PROJECTS.filter(function(p){return(area=="All"||p.area==area)&&(type=="All"||p.type==type)});
 $("list").innerHTML=l.length?l.map(function(p){
  var m="Hi, I am interested in "+p.name+", "+p.area;
  return'<div class="card"><div class="img" style="background:linear-gradient(135deg,'+p.c+')"><em>'+p.type+'</em><span>'+p.icon+'</span></div><div class="cb"><h3>'+p.name+'</h3><p>📍 '+p.area+', Visakhapatnam</p><div class="row"><a class="btn" href="https://wa.me/918978954154?text='+encodeURIComponent(m)+'">Enquire</a><a class="btn alt" href="tel:8978954154">Call</a></div></div></div>'
 }).join(''):'<div class="empty">No projects here yet. Call us for upcoming launches.</div>';
 $("types").innerHTML=TYPES.map(function(t){return'<button class="chip'+(t==type?' on':'')+'" data-t="'+t+'">'+t+'</button>'}).join('');
}
$("types").addEventListener("click",function(e){var t=e.target.getAttribute("data-t");if(t){type=t;draw()}});
$("area").addEventListener("change",function(){area=this.value;draw()});
$("vids").innerHTML=VIDEOS.map(function(v){return'<a class="vid" href="'+v.u+'" target="_blank" rel="noopener" style="background:linear-gradient(160deg,'+v.c+')"><span class="play">▶</span><span>'+v.t+'</span></a>'}).join('');
function wa(){var m="Hi, I am "+($("nm").value||"a customer")+" ("+($("ph").value||"")+"). Please call me about properties in "+$("ar").value+".";$("wa").href="https://wa.me/918978954154?text="+encodeURIComponent(m)}
["nm","ph","ar"].forEach(function(i){$(i).addEventListener("input",wa)});wa();draw();
