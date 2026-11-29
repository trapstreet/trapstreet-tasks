// The public arm reads published facts. It never submits a form or follows links.
export const publicPages = [
  {id:'pep-created',url:'https://peps.python.org/pep-0020/',q:'What creation date is given for PEP 20? Copy the date as printed.',a:'19-Aug-2004'},
  {id:'iana-idn',url:'https://www.iana.org/domains/reserved',q:'What ASCII A-label corresponds to the traditional Chinese test domain? Copy the A-label.',a:'xn--g6w251d'},
  {id:'sqlite-function',url:'https://sqlite.org/whentouse.html',q:'Which C library function does this page say SQLite competes with? Include the parentheses.',a:'fopen()'},
  {id:'rfc-month',url:'https://www.rfc-editor.org/info/rfc9110/',q:'What month and year was RFC 9110 published? Write the full English month and year.',a:'June 2022'},
  {id:'pep-post-history',url:'https://peps.python.org/pep-0020/',q:'What date does PEP 20 list under Post-History? Copy the printed date.',a:'22-Aug-2004'},
  {id:'iana-korean',url:'https://www.iana.org/domains/reserved',q:'Copy the ASCII A-label for the Korean test IDN from the row for Korean.',a:'xn--9t4b11yi5a'},
  {id:'sqlite-open',url:'https://sqlite.org/whentouse.html',q:'Under Application file format, which function does File/Open call? Include the parentheses.',a:'sqlite3_open()'},
  {id:'rfc-standard',url:'https://www.rfc-editor.org/info/rfc9110/',q:'What is the STD series number of RFC 9110? Return just the integer.',a:'97'},
];
