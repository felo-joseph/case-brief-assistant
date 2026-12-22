// Later history checked by hand. "proof" must appear word for word in the later
// case, and the builder reports it if it does not. "name" marks a later case that
// is not in the library; its text is read from Harvard to check the proof.
// kind: overruled | partly | limited | replaced
export const TREATMENTS = [
  { cite: '410 U.S. 113', by: '597 U.S. 215', kind: 'overruled', proof: 'Roe and Casey must be overruled' },
  { cite: '505 U.S. 833', by: '597 U.S. 215', kind: 'overruled', proof: 'Roe and Casey must be overruled' },
  { cite: '467 U.S. 837', by: '603 U.S. 369', kind: 'overruled', proof: 'Chevron is overruled' },
  { cite: '431 U.S. 209', by: '585 U.S. 878', kind: 'overruled', proof: 'was wrongly decided and is now overruled' },
  { cite: '504 U.S. 298', by: '585 U.S. 162', kind: 'overruled', proof: 'should be, and now are, overruled' },
  { cite: '440 U.S. 410', by: '587 U.S. 230', kind: 'overruled', proof: 'We therefore overrule Hall' },
  { cite: '406 U.S. 404', by: '590 U.S. 83', kind: 'overruled', proof: 'Apodaca was gravely mistaken' },
  { cite: '323 U.S. 214', by: '585 U.S. 667', kind: 'overruled', proof: 'has been overruled in the court of history' },
  { cite: '403 U.S. 602', by: '597 U.S. 507', kind: 'limited', proof: 'In place of Lemon and the endorsement test', note: 'The Court now uses a history-based test instead of the one from this case.' },
  { cite: '295 U.S. 602', by: '609 U.S. 422', kind: 'overruled', proof: "If anything more is left of Humphrey's, we overrule it" },
  { cite: '163 U.S. 537', by: '347 U.S. 483', kind: 'overruled', proof: 'contrary to this finding is rejected' },
  { cite: '355 U.S. 41', by: '550 U.S. 544', kind: 'limited', proof: 'has earned its retirement', note: 'The Court retired the "no set of facts" pleading standard from this case.' },
  { cite: '478 U.S. 186', by: '539 U.S. 558', kind: 'overruled', proof: 'should be and now is overruled' },
  { cite: '539 U.S. 306', by: '600 U.S. 181', kind: 'limited', proof: 'must therefore be invalidated under the Equal Protection Clause', note: 'The Court struck down race-conscious admissions programs without saying in so many words that this case is overruled.' },
  { cite: '438 U.S. 265', by: '600 U.S. 181', kind: 'limited', proof: 'must therefore be invalidated under the Equal Protection Clause', note: 'The Court struck down race-conscious admissions programs without saying in so many words that this case is overruled.' },
  { cite: '60 U.S. 393', by: '83 U.S. 36', kind: 'replaced', proof: 'it overturns the Dred Scott decision', note: 'The Fourteenth Amendment (1868) reversed its holding on citizenship.' },
  // Listed as overruled in Congress's table, which does not say how much of each case is gone.
  { cite: '95 U.S. 714', by: '433 U.S. 186', name: 'Shaffer v. Heitner', kind: 'partly', proof: 'To the extent that prior decisions are inconsistent with this standard, they are overruled', note: 'Shaffer applied the minimum contacts test to lawsuits based on property, and overruled earlier decisions as far as they conflict with it.' },
  { cite: '362 U.S. 257', by: '448 U.S. 83', name: 'United States v. Salvucci', kind: 'partly', proof: 'is therefore overruled', note: 'Salvucci overruled the "automatic standing" rule from this case.' },
  { cite: '365 U.S. 167', by: '436 U.S. 658', kind: 'partly', proof: 'insofar as it holds that local governments are wholly immune from suit', note: 'Monell overruled only the part that said local governments can never be sued under Section 1983.' },
  { cite: '372 U.S. 293', by: '504 U.S. 1', name: 'Keeney v. Tamayo-Reyes', kind: 'partly', proof: 'holding in this respect must be overruled', note: 'Keeney overruled the part about when a prisoner who failed to develop the facts in state court can get a federal hearing.' },
  { cite: '386 U.S. 18', by: '499 U.S. 279', name: 'Arizona v. Fulminante', kind: 'limited', proof: 'Since five Justices have determined that harmless-error analysis applies to coerced confessions', note: 'Congress lists this case as overruled, but that is easy to misread. Fulminante kept the harmless-error rule from this case and applied it to coerced confessions too.' },
  { cite: '395 U.S. 711', by: '490 U.S. 794', name: 'Alabama v. Smith', kind: 'partly', proof: 'we overrule Simpson v. Rice, supra, to that extent', note: 'Smith overruled Simpson v. Rice, which was decided together with this case, on when a longer second sentence is presumed to be punishment for appealing.' },
  { cite: '407 U.S. 67', by: '416 U.S. 600', name: 'Mitchell v. W. T. Grant Co.', kind: 'limited', proof: 'withdraws significantly from the full reach of that', note: 'The main opinion in Mitchell did not say it was overruling this case. Justice Powell, who agreed with the result, wrote that it did in part, and the dissent said it did.' },
  { cite: '451 U.S. 527', by: '474 U.S. 327', name: 'Daniels v. Williams', kind: 'partly', proof: 'overrule Parratt to the extent that it states that mere lack of due care', note: 'Daniels overruled the part that said a careless act by an official can deprive someone of due process.' },
  { cite: '533 U.S. 194', by: '555 U.S. 223', name: 'Pearson v. Callahan', kind: 'partly', proof: 'it should no longer be regarded as mandatory', note: 'Courts no longer have to answer the two qualified immunity questions in the order this case required, though they still may.' },
  { cite: '198 U.S. 45', by: '372 U.S. 726', kind: 'overruled', proof: 'has long since been discarded', note: 'The Court dropped the approach this case stands for.' },
];
