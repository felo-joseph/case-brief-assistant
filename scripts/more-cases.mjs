import fs from 'node:fs';
// More cases taught in college and first-year law courses.
// Each line is written from the citation as taught, then checked by the builder.
// A line that does not match the source file is left out and reported.
const read = (s, keys) => s.trim().split('\n').map((l) => Object.fromEntries(l.split('|').map((v, i) => [keys[i], v])));

// U.S. Supreme Court up to 2012: "citation|word that must appear in the name".
export const MORE = read(`
419 U.S. 565|Goss
422 U.S. 563|Donaldson
430 U.S. 651|Ingraham
435 U.S. 78|Horowitz
474 U.S. 214|Ewing
408 U.S. 564|Roth
408 U.S. 593|Sindermann
391 U.S. 563|Pickering
461 U.S. 138|Connick
547 U.S. 410|Garcetti
457 U.S. 853|Pico
393 U.S. 97|Epperson
482 U.S. 578|Aguillard
472 U.S. 38|Jaffree
465 U.S. 668|Lynch
492 U.S. 573|Allegheny
545 U.S. 844|Creary
545 U.S. 677|Van Orden
536 U.S. 822|Earls
515 U.S. 646|Vernonia
469 U.S. 325|T. L. O.
557 U.S. 364|Safford
503 U.S. 60|Gwinnett
524 U.S. 274|Gebser
526 U.S. 629|Davis
441 U.S. 677|Cannon
544 U.S. 167|Jackson
458 U.S. 176|Rowley
457 U.S. 202|Plyler
457 U.S. 731|Fitzgerald
457 U.S. 800|Harlow
462 U.S. 919|Chadha
478 U.S. 714|Bowsher
299 U.S. 304|Curtiss
317 U.S. 1|Quirin
339 U.S. 763|Eisentrager
453 U.S. 654|Dames
272 U.S. 52|Myers
307 U.S. 433|Coleman
48 U.S. 1|Luther
328 U.S. 549|Colegrove
364 U.S. 339|Gomillion
372 U.S. 368|Gray
376 U.S. 1|Wesberry
383 U.S. 663|Harper
446 U.S. 55|Bolden
478 U.S. 30|Gingles
553 U.S. 181|Crawford
274 U.S. 357|Whitney
283 U.S. 359|Stromberg
299 U.S. 353|Jonge
341 U.S. 494|Dennis
354 U.S. 298|Yates
357 U.S. 449|Alabama
340 U.S. 315|Feiner
337 U.S. 1|Terminiello
310 U.S. 296|Cantwell
312 U.S. 569|Cox
425 U.S. 748|Virginia
447 U.S. 557|Hudson
395 U.S. 367|Red Lion
418 U.S. 241|Tornillo
438 U.S. 726|Pacifica
435 U.S. 765|Bellotti
460 U.S. 37|Perry
468 U.S. 288|Clark
485 U.S. 46|Hustler
478 U.S. 675|Fraser
484 U.S. 260|Hazelwood
508 U.S. 384|Lamb
454 U.S. 263|Widmar
458 U.S. 747|Ferber
535 U.S. 234|Ashcroft
538 U.S. 343|Black
394 U.S. 557|Stanley
475 U.S. 41|Renton
500 U.S. 173|Rust
559 U.S. 460|Stevens
555 U.S. 460|Summum
430 U.S. 705|Wooley
547 U.S. 47|Rumsfeld
232 U.S. 383|Weeks
277 U.S. 438|Olmstead
338 U.S. 25|Wolf
287 U.S. 45|Powell
304 U.S. 458|Zerbst
316 U.S. 455|Betts
407 U.S. 25|Argersinger
391 U.S. 145|Duncan
380 U.S. 400|Pointer
378 U.S. 1|Malloy
395 U.S. 784|Benton
373 U.S. 83|Brady
405 U.S. 150|Giglio
466 U.S. 668|Strickland
467 U.S. 649|Quarles
468 U.S. 897|Leon
462 U.S. 213|Gates
395 U.S. 752|Chimel
412 U.S. 218|Schneckloth
446 U.S. 291|Innis
451 U.S. 477|Edwards
475 U.S. 412|Moran
530 U.S. 428|Dickerson
560 U.S. 370|Berghuis
471 U.S. 1|Garner
490 U.S. 386|Graham
476 U.S. 79|Batson
481 U.S. 279|Cleskey
422 U.S. 806|Faretta
397 U.S. 358|Winship
407 U.S. 514|Barker
442 U.S. 735|Smith
425 U.S. 435|Miller
486 U.S. 35|Greenwood
476 U.S. 207|Ciraolo
466 U.S. 170|Oliver
460 U.S. 276|Knotts
500 U.S. 565|Acevedo
456 U.S. 798|Ross
528 U.S. 119|Wardlow
547 U.S. 586|Hudson
555 U.S. 135|Herring
556 U.S. 332|Gant
408 U.S. 471|Morrissey
370 U.S. 660|Robinson
392 U.S. 514|Powell
463 U.S. 277|Solem
501 U.S. 957|Harmelin
538 U.S. 11|Ewing
554 U.S. 407|Kennedy
458 U.S. 782|Enmund
481 U.S. 137|Tison
342 U.S. 165|Rochin
342 U.S. 246|Morissette
110 U.S. 516|Hurtado
332 U.S. 46|Adamson
431 U.S. 494|Moore
434 U.S. 374|Zablocki
491 U.S. 110|Michael H
478 U.S. 186|Bowers
431 U.S. 678|Carey
448 U.S. 297|Rae
489 U.S. 189|DeShaney
424 U.S. 693|Paul
445 U.S. 480|Vitek
470 U.S. 532|Loudermill
407 U.S. 67|Fuentes
395 U.S. 337|Sniadach
394 U.S. 618|Shapiro
473 U.S. 432|Cleburne
427 U.S. 307|Murgia
429 U.S. 252|Arlington
442 U.S. 256|Feeney
458 U.S. 718|Hogan
450 U.S. 464|Michael M
453 U.S. 57|Rostker
466 U.S. 429|Palmore
448 U.S. 448|Fullilove
488 U.S. 469|Croson
497 U.S. 547|Metro
365 U.S. 715|Burton
407 U.S. 163|Moose
419 U.S. 345|Jackson
436 U.S. 149|Flagg
391 U.S. 430|Green
413 U.S. 189|Keyes
498 U.S. 237|Dowell
339 U.S. 637|Laurin
305 U.S. 337|Gaines
347 U.S. 497|Bolling
347 U.S. 475|Hernandez
298 U.S. 238|Carter
297 U.S. 1|Butler
301 U.S. 619|Helvering
483 U.S. 203|Dole
426 U.S. 833|Usery
469 U.S. 528|Garcia
156 U.S. 1|Knight
188 U.S. 321|Lottery
252 U.S. 416|Holland
53 U.S. 299|Cooley
437 U.S. 617|Philadelphia
450 U.S. 662|Kassel
397 U.S. 137|Pike
432 U.S. 333|Hunt
477 U.S. 131|Taylor
514 U.S. 779|Thornton
17 U.S. 518|Dartmouth
36 U.S. 420|Charles River
10 U.S. 87|Fletcher
290 U.S. 398|Blaisdell
21 U.S. 543|Johnson
31 U.S. 515|Worcester
74 U.S. 506|Cardle
41 U.S. 539|Prigg
134 U.S. 1|Hans
209 U.S. 123|Young
41 U.S. 1|Swift
95 U.S. 714|Pennoyer
433 U.S. 186|Shaffer
444 U.S. 286|Volkswagen
471 U.S. 462|Burger King
480 U.S. 102|Asahi
466 U.S. 408|Helicopteros
495 U.S. 604|Burnham
357 U.S. 235|Hanson
355 U.S. 220|Gee
499 U.S. 585|Carnival
380 U.S. 460|Hanna
356 U.S. 525|Byrd
326 U.S. 99|Guaranty
383 U.S. 715|Gibbs
437 U.S. 365|Kroger
211 U.S. 149|Mottley
545 U.S. 308|Grable
477 U.S. 317|Celotex
477 U.S. 242|Anderson
329 U.S. 495|Hickman
449 U.S. 383|Upjohn
311 U.S. 32|Hansberry
417 U.S. 156|Eisen
521 U.S. 591|Amchem
454 U.S. 235|Piper
559 U.S. 77|Hertz
559 U.S. 393|Shady Grove
439 U.S. 322|Parklane
411 U.S. 792|Donnell
477 U.S. 57|Meritor
490 U.S. 228|Price
510 U.S. 17|Harris
523 U.S. 75|Oncale
557 U.S. 557|Ricci
443 U.S. 193|Weber
480 U.S. 616|Johnson
550 U.S. 618|Ledbetter
524 U.S. 775|Faragher
524 U.S. 742|Ellerth
323 U.S. 134|Skidmore
401 U.S. 402|Overton
435 U.S. 519|Vermont
463 U.S. 29|State Farm
533 U.S. 218|Mead
519 U.S. 452|Auer
531 U.S. 457|Whitman
448 U.S. 607|Petroleum
464 U.S. 417|Sony
499 U.S. 340|Feist
510 U.S. 569|Campbell
545 U.S. 913|Grokster
447 U.S. 303|Chakrabarty
248 U.S. 215|Associated Press
551 U.S. 877|Leegin
221 U.S. 1|Standard Oil
260 U.S. 393|Pennsylvania Coal
272 U.S. 365|Euclid
458 U.S. 419|Loretto
483 U.S. 825|Nollan
512 U.S. 374|Dolan
535 U.S. 302|Tahoe
348 U.S. 26|Berman
467 U.S. 229|Midkiff
517 U.S. 559|BMW
538 U.S. 408|State Farm
100 U.S. 303|Strauder
92 U.S. 542|Cruikshank
88 U.S. 162|Minor
130 U.S. 581|Chinese
149 U.S. 698|Fong
112 U.S. 94|Elk
182 U.S. 244|Downes
158 U.S. 564|Debs
483 U.S. 635|Anderson
533 U.S. 194|Saucier
555 U.S. 223|Pearson
543 U.S. 499|Johnson
378 U.S. 184|Jacobellis
390 U.S. 629|Ginsberg
413 U.S. 49|Paris
376 U.S. 254|Sullivan
388 U.S. 130|Butts
472 U.S. 749|Dun
497 U.S. 1|Milkovich
438 U.S. 154|Franks
389 U.S. 128|Mempa
387 U.S. 294|Hayden
403 U.S. 443|Coolidge
445 U.S. 573|Payton
399 U.S. 149|California
448 U.S. 56|Roberts
471 U.S. 539|Harper
506 U.S. 390|Herrera
477 U.S. 399|Ford
403 U.S. 528|Keiver
379 U.S. 536|Cox
383 U.S. 131|Brown
372 U.S. 229|Edwards
394 U.S. 147|Shuttlesworth
458 U.S. 886|Claiborne
392 U.S. 83|Flast
418 U.S. 166|Richardson
468 U.S. 737|Allen
454 U.S. 464|Valley Forge
551 U.S. 587|Hein
455 U.S. 252|Lee
450 U.S. 707|Thomas
435 U.S. 618|Daniel
330 U.S. 75|Mitchell
413 U.S. 601|Broadrick
424 U.S. 507|Hudgens
447 U.S. 74|Pruneyard
326 U.S. 501|Marsh
392 U.S. 409|Jones
427 U.S. 160|Runyon
`, ['cite', 'must']);

// 2013 on, read from the Supreme Court's own files: "citation|short name".
export const MORE_RECENT = read(`
569 U.S. 141|Missouri v. McNeely
569 U.S. 435|Maryland v. King
569 U.S. 576|Association for Molecular Pathology v. Myriad Genetics, Inc.
570 U.S. 1|Arizona v. Inter Tribal Council of Ariz., Inc.
570 U.S. 205|Agency for Int'l Development v. Alliance for Open Society Int'l, Inc.
570 U.S. 637|Adoptive Couple v. Baby Girl
572 U.S. 393|Navarette v. California
574 U.S. 54|Heien v. North Carolina
575 U.S. 348|Rodriguez v. United States
576 U.S. 519|Texas Dept. of Housing and Community Affairs v. Inclusive Communities Project, Inc.
576 U.S. 591|Johnson v. United States
577 U.S. 92|Hurst v. Florida
577 U.S. 190|Montgomery v. Louisiana
578 U.S. 330|Spokeo, Inc. v. Robins
579 U.S. 438|Birchfield v. North Dakota
580 U.S. 100|Buck v. Davis
580 U.S. 206|Pena-Rodriguez v. Colorado
582 U.S. 255|Bristol-Myers Squibb Co. v. Superior Court of Cal., San Francisco Cty.
587 U.S. 329|Herrera v. Wyoming
588 U.S. 284|Flowers v. Mississippi
591 U.S. 657|Little Sisters of the Poor Saints Peter and Paul Home v. Pennsylvania
591 U.S. 732|Our Lady of Guadalupe School v. Morrissey-Berru
591 U.S. 894|McGirt v. Oklahoma
593 U.S. 1|Google LLC v. Oracle America, Inc.
593 U.S. 98|Jones v. Mississippi
593 U.S. 194|Caniglia v. Strom
594 U.S. 595|Americans for Prosperity Foundation v. Bonta
595 U.S. 109|National Federation of Independent Business v. OSHA
596 U.S. 289|Federal Election Comm'n v. Ted Cruz for Senate
598 U.S. 471|Twitter, Inc. v. Taamneh
598 U.S. 508|Andy Warhol Foundation for Visual Arts, Inc. v. Goldsmith
598 U.S. 651|Sackett v. EPA
599 U.S. 140|Jack Daniel's Properties, Inc. v. VIP Products LLC
599 U.S. 255|Haaland v. Brackeen
601 U.S. 187|Lindke v. Freed
602 U.S. 175|National Rifle Association of America v. Vullo
602 U.S. 406|Garland v. Cargill
602 U.S. 821|Erlinger v. United States
603 U.S. 799|Corner Post, Inc. v. Board of Governors, FRS
`, ['cite', 'name']);

// Other courts: "Harvard folder|book|volume|page|word in the name|year".
export const OTHER = read(`
nh|N.H.|84|114|Hawkins|1929
va|Va.|196|493|Lucy|1954
ny|N.Y.|124|538|Hamer|1891
ny|N.Y.|222|88|Wood|1917
ny|N.Y.|230|239|Jacob|1921
f2d|F.2d|350|445|Williams|1965
minn|Minn.|251|188|Lefkowitz|1957
f-supp-2d|F. Supp. 2d|88|116|Leonard|1999
f3d|F.3d|86|1447|ProCD|1996
f3d|F.3d|105|1147|Hill|1997
f3d|F.3d|306|17|Specht|2002
cal-2d|Cal. 2d|51|409|Drennan|1958
neb|Neb.|57|51|Ricketts|1898
mass|Mass.|20|207|Mills|1825
ala|Ala.|8|131|Kirksey|1845
mich|Mich.|66|568|Sherwood|1887
wis-2d|Wis. 2d|26|683|Hoffman|1965
p2d|P.2d|382|109|Peevyhouse|1962
f|F.|117|99|Alaska|1902
f-supp|F. Supp.|190|116|Frigaliment|1960
minn|Minn.|205|163|Groves|1939
cal-3d|Cal. 3d|3|176|Parker|1970
f2d|F.2d|35|301|Luten|1929
ala-app|Ala. App.|27|82|Webb|1935
cal-2d|Cal. 2d|69|33|Pacific Gas|1968
cal-2d|Cal. 2d|68|222|Masterson|1968
ny|N.Y.|246|369|Allegheny|1927
mass|Mass.|363|579|Sullivan|1973
ri|R.I.|113|482|Angel|1974
sw2d|S.W.2d|226|673|Batsakis|1949
f2d|F.2d|769|1284|Lake River|1985
nj|N.J.|109|396|Baby M|1988
ny|N.Y.|248|339|Palsgraf|1928
ny|N.Y.|217|382|MacPherson|1916
f2d|F.2d|159|169|Carroll|1947
f2d|F.2d|60|737|Hooper|1932
cal-3d|Cal. 3d|17|425|Tarasoff|1976
cal-2d|Cal. 2d|33|80|Summers|1948
cal-2d|Cal. 2d|24|453|Escola|1944
cal-2d|Cal. 2d|59|57|Greenman|1963
cal-3d|Cal. 3d|26|588|Sindell|1980
cal-3d|Cal. 3d|13|804|Li|1975
nw2d|N.W.2d|183|657|Katko|1971
wash-2d|Wash. 2d|46|197|Garratt|1955
cal-2d|Cal. 2d|25|486|Ybarra|1944
cal-2d|Cal. 2d|69|108|Rowland|1968
cal-2d|Cal. 2d|68|728|Dillon|1968
cal-3d|Cal. 3d|48|644|Thing|1989
nj|N.J.|32|358|Henningsen|1960
ny|N.Y.|228|164|Martin|1920
wis|Wis.|80|523|Vosburg|1891
mass|Mass.|60|292|Brown|1850
f2d|F.2d|464|772|Canterbury|1972
ny-2d|N.Y. 2d|26|219|Boomer|1970
ny|N.Y.|255|170|Ultramares|1931
ny|N.Y.|250|479|Murphy|1929
ny|N.Y.|280|124|Tedla|1939
ny|N.Y.|232|176|Wagner|1921
cal-app-3d|Cal. App. 3d|119|757|Grimshaw|1981
cal-4th|Cal. 4th|3|296|Knight|1992
cal-3d|Cal. 3d|20|413|Barker|1978
cal-3d|Cal. 3d|51|120|Moore|1990
ga|Ga.|122|190|Pavesich|1905
f2d|F.2d|202|866|Haelan|1953
f2d|F.2d|849|460|Midler|1988
f2d|F.2d|971|1395|White|1992
f3d|F.3d|129|327|Zeran|1997
cai|Cai.|3|175|Pierson|1805
f|F.|8|159|Ghen|1881
f2d|F.2d|428|1071|Javins|1970
nj|N.J.|58|297|Shack|1971
wis-2d|Wis. 2d|209|605|Jacque|1997
ariz|Ariz.|108|178|Spur|1972
ad2d|A.D.2d|169|254|Stambovsky|1991
cal-3d|Cal. 3d|18|660|Marvin|1976
ny|N.Y.|115|506|Riggs|1889
nj|N.J.|67|151|Burlington|1975
nj|N.J.|74|446|Sommer|1977
vt|Vt.|144|150|Hilder|1984
cal-4th|Cal. 4th|8|361|Nahrstedt|1994
ny-2d|N.Y. 2d|68|96|Goetz|1986
mass|Mass.|316|383|Welansky|1944
f2d|F.2d|214|862|Durham|1954
f2d|F.2d|471|969|Brawner|1972
nc|N.C.|324|253|Norman|1989
nj|N.J.|97|178|Kelly|1984
f2d|F.2d|532|697|Jewell|1976
md|Md.|289|230|Rusk|1981
cal-4th|Cal. 4th|45|1172|Chun|2009
pa|Pa.|412|525|Carroll|1963
f2d|F.2d|483|1222|Peterson|1973
w-va|W. Va.|194|657|Guthrie|1995
f-cas|F. Cas.|26|360|Holmes|1842
ny|N.Y.|246|334|Rizzo|1927
pa|Pa.|354|180|Malone|1946
mass|Mass.|474|624|Carter|2016
mass|Mass.|440|309|Goodridge|2003
vt|Vt.|170|194|Baker|1999
cal-2d|Cal. 2d|32|711|Perez|1948
mass|Mass.|45|111|Hunt|1842
nw2d|N.W.2d|763|862|Varnum|2009
conn|Conn.|289|135|Kerrigan|2008
nj|N.J.|70|10|Quinlan|1976
cal-3d|Cal. 3d|5|584|Serrano|1971
f2d|F.2d|161|774|Mendez|1947
f-supp|F. Supp.|64|544|Mendez|1946
f-supp-2d|F. Supp. 2d|400|707|Kitzmiller|2005
f-cas|F. Cas.|6|546|Corfield|1823
f-cas|F. Cas.|24|829|Anthony|1873
f3d|F.3d|253|34|Microsoft|2001
f2d|F.2d|148|416|Aluminum|1945
f3d|F.3d|804|202|Google|2015
f3d|F.3d|239|1004|Napster|2001
f3d|F.3d|508|1146|Amazon|2007
f2d|F.2d|982|693|Altai|1992
f3d|F.3d|888|418|Naruto|2018
f3d|F.3d|521|1157|Roommates|2008
f3d|F.3d|631|266|Warshak|2010
f3d|F.3d|676|854|Nosal|2012
f3d|F.3d|699|169|Windsor|2012
f3d|F.3d|853|339|Hively|2017
f-supp|F. Supp.|721|852|Doe|1989
f2d|F.2d|294|150|Dixon|1961
f3d|F.3d|903|575|Doe|2018
f3d|F.3d|527|41|Doninger|2008
f3d|F.3d|650|915|Blue Mountain|2011
f3d|F.3d|652|565|Kowalski|2011
f3d|F.3d|650|205|Layshock|2011
f2d|F.2d|363|744|Burnside|1966
f3d|F.3d|858|1034|Whitaker|2017
f2d|F.2d|354|608|Scenic|1965
f2d|F.2d|449|1109|Calvert|1971
mich|Mich.|204|459|Dodge|1919
ny|N.Y.|249|458|Meinhard|1928
a2d|A.2d|488|858|Gorkom|1985
a2d|A.2d|493|946|Unocal|1985
a2d|A.2d|698|959|Caremark|1996
f2d|F.2d|401|833|Texas Gulf|1968
ny-2d|N.Y. 2d|18|414|Walkovszky|1966
f|F.|293|1013|Frye|1923
f2d|F.2d|139|774|Dioguardi|1944
f-supp|F. Supp.|952|1119|Zippo|1997
frd|F.R.D.|217|309|Zubulake|2003
f2d|F.2d|72|705|Ulysses|1934
f3d|F.3d|599|686|Speechnow|2010
f2d|F.2d|561|983|Barnes|1977
f2d|F.2d|641|934|Bundy|1981
f3d|F.3d|444|1104|Jespersen|2006
`, ['slug', 'book', 'vol', 'page', 'must', 'year']);

// Better-known names for other courts, keyed by our id.
export const OTHER_NAMES = {
  'f2d-60-737': 'The T.J. Hooper',
};

// Left out because our copy and the outside record disagree and nobody has read them yet.
export const SKIP = JSON.parse(fs.readFileSync('scripts/skipped.json', 'utf8'));
