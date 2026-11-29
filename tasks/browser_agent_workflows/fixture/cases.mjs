const escape = (v) => String(v).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const words = ["Cedar","Birch","Ash","Elm","Pine","Maple","Willow","Yew"];
const number = (seed,k) => (Math.imul(seed + 21, 1664525) + k * 3571 + 1013904223) >>> 0;
const button = name => '<button aria-label="'+escape(name)+'" data-name="'+escape(name)+'">'+escape(name)+'</button>';
const field = name => '<label>'+escape(name)+'<input aria-label="'+escape(name)+'"></label>';
export const families = ["extract","inventory","invoice","ticket","catalog","calendar","locale","handoff","frame","shadow","dynamic","correction"];
export function makeCase(family,seed) {
  const n=number(seed,1), brand=words[n%words.length], item=brand+'-'+(100+n%701), other=words[(n+1)%8], ref='T'+(2100+n%7000);
  const qty=2+n%8, price=13+n%24, money=qty*price, date='2026-12-'+String(10+n%17), choices=[brand,other,words[(n+3)%8]];
  const rows=[['Name','Units','Unit price'],[brand,qty,price],[other,qty+1,price+3],[choices[2],qty+2,price-2]];
  const table='<table>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+escape(v)+'</td>').join('')+'</tr>').join('')+'</table>';
  const forms=(...names)=>names.map(field).join('');
  const read=(prompt,html,answer)=>({prompt,html,answer:String(answer),steps:[]});
  const operate=(prompt,pages,steps)=>({prompt,pages,steps});
  switch(family){
    case 'extract':return read('Return only the tracking reference for '+item+'.','<p>'+other+'-43 &nbsp; '+(ref+'X')+'</p><p>'+item+' &nbsp; '+ref+'</p>',ref);
    case 'inventory':return read('Return only the number of units of '+brand+' in stock.',table,qty);
    case 'invoice':return read('Return only the line total for '+brand+' (units multiplied by unit price).',table,money);
    case 'locale':return read('Return the ISO date (YYYY-MM-DD) of the '+brand+' shipment. Dates use DD/MM/YYYY.','<p>'+brand+' '+date.slice(-2)+'/12/2026</p><p>'+other+' 01/12/2026</p>',date);
    case 'ticket':return operate('Create a ticket with subject '+item+' and priority High.',[forms('Subject')+button('High')+button('Normal'),button('Create ticket')],[{action:'High',fields:{Subject:item}},{action:'Create ticket'}]);
    case 'catalog':return operate('Reserve two units of '+brand+' for pickup. Stop when reserved.',[choices.map(button).join(''),forms('Quantity')+button('Reserve')],[{action:brand},{action:'Reserve',fields:{Quantity:'2'}}]);
    case 'calendar':return operate('Schedule visit '+ref+' for '+date+' and confirm it.',[forms('Visit code','Date YYYY-MM-DD')+button('Review'),button('Confirm')],[{action:'Review',fields:{'Visit code':ref,'Date YYYY-MM-DD':date}},{action:'Confirm'}]);
    case 'handoff':return operate('In the signed-in demo workspace, open '+brand+' and assign ticket '+ref+' to '+other+'.',[choices.map(button).join(''),'<p>Ticket '+ref+'</p>'+forms('Owner')+button('Save owner')],[{action:brand},{action:'Save owner',fields:{Owner:other}}]);
    case 'frame':return operate('Enter '+ref+' in the embedded partner form and submit.',[forms('Partner reference')+button('Submit reference')],[{action:'Submit reference',fields:{'Partner reference':ref}}]);
    case 'shadow':return operate('In the address widget, change the delivery city to '+brand+'.',[forms('City')+button('Save city')],[{action:'Save city',fields:{City:brand}}]);
    case 'dynamic':return operate('Load pending shipments and release shipment '+item+'.',[button('Load pending'),[item,other+'-43',ref].map(x=>button('Release '+x)).join('')],[{action:'Load pending'},{action:'Release '+item}]);
    case 'correction':return operate('Correct the draft quantity for '+item+' from 1 to '+qty+' and approve the corrected draft.',['<p>'+item+'</p>'+field('Quantity').replace('<input ','<input value="1" ')+button('Review draft'),button('Approve draft')],[{action:'Review draft',fields:{Quantity:String(qty)}},{action:'Approve draft'}]);
  }
}

// Use the same 36 paired inputs as the Qwen study, in its published order.
export const cases = Object.fromEntries(families.flatMap((family, i) =>
  Array.from({length: 3}, (_, rep) => {
    const seed = 4231 + rep * 97 + i * 11;
    return [family + "_" + seed, {family, seed, ...makeCase(family, seed)}];
  })
));
