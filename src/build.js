const fs=require('fs');
const src=fs.readFileSync(__dirname+'/app.src.html','utf8');
const css=fs.readFileSync(__dirname+'/leaflet.css','utf8');
fs.writeFileSync(__dirname+'/../RHA_Manager.html',src.replace('/*LEAFLET_CSS*/',()=>css).replace('/*BASE_DATA*/',()=>'const BASE = '+fs.readFileSync(__dirname+'/base.json','utf8')+';').replace('/*SUPABASE_LIB*/',()=>fs.readFileSync(__dirname+'/supabase.js','utf8')));
// Autoverificación de las reglas de vigencia y coordenadas
const rules=src.split('/*RULES-START*/')[1].split('/*RULES-END*/')[0];
const T=new Function('require',rules+`
const assert=require('assert'),hoy='2026-10-18';
const e=(emi,ven)=>estadoRHA({fechaEmision:emi,fechaVencimientoOficial:ven||null},hoy);
assert.deepStrictEqual(e('2026-04-18'),{estado:'vigente',dias:182,vence:'2027-04-18'});
assert.strictEqual(e('2025-11-07').estado,'proximo'); assert.strictEqual(e('2025-11-07').dias,20);
assert.strictEqual(e('2025-10-03').estado,'vencido'); assert.strictEqual(e('2025-10-03').dias,-15);
assert.strictEqual(e('2025-10-18').estado,'proximo'); assert.strictEqual(e('2025-10-18').dias,0); // vence hoy
assert.strictEqual(e('2025-11-18').estado,'proximo'); // justo 1 mes
assert.strictEqual(e('2025-11-19').estado,'vigente'); // 1 mes + 1 día
assert.strictEqual(e('2020-01-01','2027-01-01').vence,'2027-01-01'); // oficial se respeta
assert.strictEqual(e('2020-01-01','2027-01-01').estado,'vigente');
assert.strictEqual(addMonthsISO('2024-02-29',12),'2025-02-28');
assert.strictEqual(estadoRHA({fechaEmision:'2025-02-28'},'2026-01-31').estado,'proximo'); // 31 ene +1 mes = 28 feb
assert.ok(coordOk(4.7,-74)&&!coordOk(91,0)&&!coordOk(0,181)&&!coordOk(NaN,0)&&!coordOk(Infinity,0));
assert.ok(Number.isNaN(num('')));
const p=parseCoordLines(['4.6, -74.1','',' 4.7 -74.2 ;',''].join(String.fromCharCode(10)));
assert.deepStrictEqual(p.pts,[{lat:4.6,lng:-74.1},{lat:4.7,lng:-74.2}]);
assert.strictEqual(parseCoordLines('abc').errors.length,1);
assert.strictEqual(parseCoordLines('95, 10').errors.length,1);
assert.deepStrictEqual(rutaPts({inicio:{lat:1,lng:1},intermedios:[{lat:9,lng:9},{lat:2,lng:2}],fin:{lat:3,lng:3}}).map(p=>p.lat),[1,9,2,3]); // orden registrado
assert.strictEqual(rutaLinea({inicio:{lat:1,lng:1},fin:{lat:2,lng:2}}).length,2); assert.deepStrictEqual(rutaLinea({inicio:{lat:1,lng:1},fin:{lat:2,lng:2},trazado:[1,1,1.5,1.2,2,2]}).map(p=>p.lat),[1,1.5,2]); assert.ok(mismosPuntos([{lat:1,lng:2}],[{lat:1,lng:2}])&&!mismosPuntos([{lat:1,lng:2}],[{lat:1,lng:3}])); assert.deepStrictEqual(dp([[0,0],[1,0.00001],[2,0]],0.0001),[[0,0],[2,0]]); assert.strictEqual(dp([[0,0],[1,1],[2,0]],0.0001).length,3);
assert.deepStrictEqual(parseCSV('a,"b,\\n""c""",d\\n1,2,3'),[['a','b,\\n"c"','d'],['1','2','3']]); // comillas y salto dentro de celda
assert.strictEqual(fechaUS('09/25/2023'),'2023-09-25'); assert.strictEqual(fechaUS('13/40/2023'),null); assert.strictEqual(fechaUS('25/09/2023'),'2023-09-25'); assert.ok(fechaAmbigua('11/07/2024')&&!fechaAmbigua('09/25/2023')&&!fechaAmbigua('12/12/2024')); assert.strictEqual(fechaUS(''),null);
assert.deepStrictEqual(coordTxt('4.7 -74.1\\t'),{lat:4.7,lng:-74.1}); assert.deepStrictEqual(coordTxt('10.39, -74.11'),{lat:10.39,lng:-74.11}); assert.ok(!enColombia(coordTxt('4,7'))); assert.strictEqual(coordTxt(''),null);
assert.strictEqual(estadoRHA({},hoy).estado,'sin_fecha');
const f=o=>filaRHA({NOMBRERUTA:'Ruta A',FECHA:'09/25/2023',PUNTOINICIAL:'4.7, -74.1',PUNTOFINALCOORDENADAS:'4.8, -74.0',...o});
let x=f({PUNTO1COOR:'4.75, -74.05',PUNTO2COOR:'4.76 -74.04',KMUNO:'1,5',KMUNOCOOR:'4.71, -74.09',KMUNOPELI:'Choque',KMUNORIES:'ALTO',KMCINCO:'2',KMCINCOCOORDENADAS:'4.72, -74.08',KMCINCOPELI:'4.7 -74'});
assert.deepStrictEqual(x.rha.intermedios.map(p=>p.lat),[4.75,4.76]); assert.strictEqual(x.rha.fechaEmision,'2023-09-25'); assert.strictEqual(x.rha.prohibida,false);
assert.strictEqual(x.pois.length,2); assert.ok(x.pois[0].descripcion.includes('km 1,5')&&x.pois[0].descripcion.includes('ALTO')); assert.strictEqual(x.pois[1].nombre,'Punto de peligro');
assert.ok(f({FECHA:''}).error); // sin fecha y no prohibida
x=f({NOMBRERUTA:'VIA PROHIBIDA 2',FECHA:''}); assert.ok(x.rha.prohibida&&x.rha.fechaEmision===null);
assert.ok(filaRHA({NOMBRERUTA:'NO GO ZONE X',PUNTOINICIAL:'7.1, -73.8',PUNTOFINALCOORDENADAS:'7.2, -73.7'}).rha.prohibida);
assert.ok(f({PUNTOINICIAL:'4.7, 74.1'}).error); // fuera de Colombia (signo)
assert.ok(f({PUNTO3COOR:'abc'}).error); assert.ok(f({PUNTOFINALCOORDENADAS:''}).error); assert.ok(filaRHA({NOMBRERUTA:''}).error);
assert.strictEqual(f({FECHA:'01/02/2025'}).rha.claveImport,f({FECHA:'03/04/2026'}).rha.claveImport); // renovar el RHA no cambia la clave
assert.notStrictEqual(f({}).rha.claveImport,f({PUNTOFINALCOORDENADAS:'4.9, -74.0'}).rha.claveImport);
assert.ok(f({KMUNOCOOR:'4.71, -74.09',KMUNO:'1'}).pois[0].claveImport.startsWith(f({}).rha.claveImport+'|KMUNO|'));
const Q=String.fromCharCode(34),A=String.fromCharCode(39);
assert.deepStrictEqual(dmsCoord('11°11'+A+'58'+Q+'N 74°11'+A+'30'+Q+'W'),{lat:11.199444,lng:-74.191667});
assert.deepStrictEqual(dmsCoord('4°7'+Q+'42.04'+A+'N 73°36'+A+'43.2'+Q+'W'),{lat:4.128344,lng:-73.612}); // comillas cruzadas del POB real
assert.deepStrictEqual(dmsCoord('3° 50'+A+' 33.1'+Q+' N, 73° 45'+A+' 39.3'+Q+' W'),{lat:3.842528,lng:-73.760917}); // coma entre latitud y longitud
assert.ok(dmsCoord('3°53'+A+A+'01'+Q+'N 73°37,30'+Q+'W').lat>3.88); // separadores raros
assert.strictEqual(dmsCoord('Zona Urbana'),null); assert.strictEqual(dmsCoord(''),null); assert.strictEqual(dmsCoord('11°11'+A+'58'+Q+'N'),null); // falta longitud
assert.strictEqual(dmsCoord('61°11'+A+'58'+Q+'N 74°11'+A+'30'+Q+'W'),null); // fuera de Colombia
const pob=filasPOB([[' Región Caribe'],['Ítem','Locación','PL','Municipio','Nombres','Total','','Cargo','Celular','','','Coordenadas'],['1',' Base A','Base COPS','Santamarta','Persona Uno','5','','Administrativo','3001112233','','','11°11'+A+'58'+Q+'N 74°11'+A+'30'+Q+'W'],['2','','','','Persona Dos','','','Contratista','3004445566'],['3','','ASEO','','Persona Tres','','','Serv.Generales'],['4','Base A','x','Santamarta','Persona Cuatro','','','Conductor','','','','11°11'+A+'58'+Q+'N 74°11'+A+'30'+Q+'W'],['5','Hotel B','','Yopal','Persona Cinco','','','','','','','Zona Urbana'],['POB-Región Sur'],['6','Pozo C','','Mocoa','Persona Seis','','','Ingeniero','','','','1°1'+A+'48.69'+Q+'N 76°30'+A+'11.2'+Q+'W']]);
assert.strictEqual(pob.locs.length,2); assert.deepStrictEqual(pob.sin,['Hotel B']); assert.strictEqual(pob.locs[0].region,'Caribe'); assert.strictEqual(pob.locs[1].region,'Sur');
assert.deepStrictEqual(pob.locs[0].personas.map(p=>p.n),['Persona Uno','Persona Dos','Persona Tres','Persona Cuatro']); // filas sin locación van a la anterior; la repetida suma
assert.deepStrictEqual(pob.locs[0].personas[0],{n:'Persona Uno',c:'Administrativo',e:'Base COPS'}); assert.strictEqual(pob.locs[0].personas[1].e,'Base COPS'); assert.strictEqual(pob.locs[0].personas[2].e,'ASEO'); // la empresa rige hasta que cambia
assert.ok(!JSON.stringify(pob).includes('3001112233')&&!JSON.stringify(pob).includes('Persona Cinco')); // sin teléfonos ni gente de locaciones sin coordenadas
const rr=[{id:'R1',pts:[{lat:4,lng:-74},{lat:4.5,lng:-74}]}], ac=accesosPOB([{id:'A',lat:4.2,lng:-74.01},{id:'B',lat:4.2,lng:-73.8},{id:'C',lat:10,lng:-70}],rr);
assert.ok(ac[0].conectada&&ac[0].rha==='R1'); // ≈1,1 km de la ruta
assert.ok(!ac[1].conectada&&ac[1].rha==='R1'&&ac[1].km>20&&ac[1].km<24&&Math.abs(ac[1].hasta.lng+74)<1e-9&&ac[1].firma.startsWith('R1@')); // ≈22 km: se une con el punto más cercano de R1
assert.ok(!ac[2].conectada&&ac[2].rha===null); // a más de 150 km de toda ruta
assert.strictEqual(accesosPOB([{id:'A',lat:4,lng:-74}],[]).length,1); assert.strictEqual(accesosPOB([{id:'A',lat:4,lng:-74}],[])[0].rha,null); // sin rutas RHA cargadas
console.log('reglas OK');`);
T(require);
