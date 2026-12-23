const fs=require('fs');
const src=fs.readFileSync(__dirname+'/app.src.html','utf8');
const css=fs.readFileSync(__dirname+'/leaflet.css','utf8');
fs.writeFileSync(__dirname+'/../RHA_Manager.html',src.replace('/*LEAFLET_CSS*/',()=>css).replace('/*BASE_DATA*/',()=>'const BASE = '+fs.readFileSync(__dirname+'/base.json','utf8')+';'));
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
console.log('reglas OK');`);
T(require);
