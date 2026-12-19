// Petite base de médicaments courants, pour l'aide au contrôle des ordonnances (aide n° 2).
// ⚠️ Liste volontairement courte et prudente : c'est une AIDE, le médecin décide toujours.
// Les seuils sont les doses maximales habituelles ; ils doivent être relus par un médecin
// de la clinique avant la mise en service (voir TACHES.md).

export type Classe =
  | 'paracetamol' | 'ains' | 'aspirine' | 'penicilline' | 'cephalosporine' | 'fluoroquinolone' | 'cycline' | 'sulfamide'
  | 'macrolide' | 'nitro-imidazole' | 'antipaludique-act' | 'quinine' | 'avk' | 'iec' | 'ara2' | 'diuretique'
  | 'corticoide' | 'opioide' | 'benzodiazepine' | 'antiacide' | 'fer' | 'sulfonylure' | 'antifongique-azole' | 'antiemetique'

export type Medicament = {
  id: string
  nom: string // nom affiché (DCI)
  /** Noms reconnus dans l'ordonnance : DCI et noms de marque courants */
  noms: string[]
  classes: Classe[]
  /** Dose maximale par jour chez l'enfant (mg par kg et par jour) */
  maxEnfantMgKgJour?: number
  /** Dose maximale par jour chez l'adulte (mg par jour) */
  maxAdulteMgJour?: number
  /** Âge minimum (années) en dessous duquel le médicament est déconseillé, avec la raison */
  ageMin?: { ans: number; raison: string }
  /** À éviter pendant la grossesse, avec la raison */
  grossesse?: string
}

export const MEDICAMENTS: Medicament[] = [
  { id: 'paracetamol', nom: 'Paracétamol', noms: ['paracetamol', 'doliprane', 'efferalgan', 'dafalgan', 'perfalgan'], classes: ['paracetamol'], maxEnfantMgKgJour: 80, maxAdulteMgJour: 4000 },
  { id: 'ibuprofene', nom: 'Ibuprofène', noms: ['ibuprofene', 'advil', 'brufen', 'nurofen', 'spedifen'], classes: ['ains'], maxEnfantMgKgJour: 30, maxAdulteMgJour: 2400, ageMin: { ans: 0.25, raison: 'pas avant 3 mois' }, grossesse: 'anti-inflammatoire : contre-indiqué à partir du 6e mois, à éviter avant' },
  { id: 'diclofenac', nom: 'Diclofénac', noms: ['diclofenac', 'voltarene', 'cataflam'], classes: ['ains'], maxAdulteMgJour: 150, ageMin: { ans: 15, raison: 'réservé à l\'adulte sous cette forme' }, grossesse: 'anti-inflammatoire : contre-indiqué à partir du 6e mois, à éviter avant' },
  { id: 'ketoprofene', nom: 'Kétoprofène', noms: ['ketoprofene', 'profenid', 'bi-profenid'], classes: ['ains'], maxAdulteMgJour: 300, ageMin: { ans: 15, raison: 'réservé à l\'adulte' }, grossesse: 'anti-inflammatoire : contre-indiqué à partir du 6e mois, à éviter avant' },
  { id: 'aspirine', nom: 'Aspirine', noms: ['aspirine', 'acide acetylsalicylique', 'aspegic', 'kardegic'], classes: ['aspirine'], maxAdulteMgJour: 3000, ageMin: { ans: 16, raison: 'risque de syndrome de Reye chez l\'enfant' }, grossesse: 'à forte dose : contre-indiquée à partir du 6e mois' },
  { id: 'amoxicilline', nom: 'Amoxicilline', noms: ['amoxicilline', 'clamoxyl', 'hiconcil', 'amoxil'], classes: ['penicilline'], maxEnfantMgKgJour: 100, maxAdulteMgJour: 6000 },
  { id: 'amox-clav', nom: 'Amoxicilline + acide clavulanique', noms: ['augmentin', 'amoxicilline acide clavulanique', 'amoxiclav', 'ciblor'], classes: ['penicilline'], maxEnfantMgKgJour: 100, maxAdulteMgJour: 3000 },
  { id: 'ceftriaxone', nom: 'Ceftriaxone', noms: ['ceftriaxone', 'rocephine', 'triaxon'], classes: ['cephalosporine'], maxEnfantMgKgJour: 100, maxAdulteMgJour: 4000 },
  { id: 'cefixime', nom: 'Céfixime', noms: ['cefixime', 'oroken'], classes: ['cephalosporine'], maxEnfantMgKgJour: 8, maxAdulteMgJour: 400 },
  { id: 'ciprofloxacine', nom: 'Ciprofloxacine', noms: ['ciprofloxacine', 'ciflox', 'cipro'], classes: ['fluoroquinolone'], maxAdulteMgJour: 1500, ageMin: { ans: 15, raison: 'déconseillée pendant la croissance (articulations)' }, grossesse: 'fluoroquinolone : à éviter pendant la grossesse' },
  { id: 'doxycycline', nom: 'Doxycycline', noms: ['doxycycline', 'vibramycine', 'doxy'], classes: ['cycline'], maxAdulteMgJour: 200, ageMin: { ans: 8, raison: 'colore les dents de l\'enfant' }, grossesse: 'cycline : contre-indiquée à partir du 2e trimestre' },
  { id: 'cotrimoxazole', nom: 'Cotrimoxazole', noms: ['cotrimoxazole', 'bactrim', 'sulfamethoxazole'], classes: ['sulfamide'], ageMin: { ans: 0.12, raison: 'pas avant 6 semaines' }, grossesse: 'à éviter au 1er trimestre et en fin de grossesse' },
  { id: 'azithromycine', nom: 'Azithromycine', noms: ['azithromycine', 'zithromax', 'azithro'], classes: ['macrolide'], maxAdulteMgJour: 500 },
  { id: 'erythromycine', nom: 'Érythromycine', noms: ['erythromycine', 'erythrocine'], classes: ['macrolide'] },
  { id: 'metronidazole', nom: 'Métronidazole', noms: ['metronidazole', 'flagyl'], classes: ['nitro-imidazole'], maxEnfantMgKgJour: 40, maxAdulteMgJour: 2000 },
  { id: 'artemether-lumefantrine', nom: 'Artéméther + luméfantrine', noms: ['artemether lumefantrine', 'coartem', 'lumartem', 'coarsucam'], classes: ['antipaludique-act'] },
  { id: 'artesunate-amodiaquine', nom: 'Artésunate + amodiaquine', noms: ['artesunate amodiaquine', 'asaq', 'camoquin'], classes: ['antipaludique-act'] },
  { id: 'artesunate', nom: 'Artésunate', noms: ['artesunate'], classes: ['antipaludique-act'] },
  { id: 'quinine', nom: 'Quinine', noms: ['quinine', 'quinimax', 'arsiquinoforme'], classes: ['quinine'] },
  { id: 'warfarine', nom: 'Warfarine', noms: ['warfarine', 'coumadine'], classes: ['avk'] },
  { id: 'acenocoumarol', nom: 'Acénocoumarol', noms: ['acenocoumarol', 'sintrom'], classes: ['avk'] },
  { id: 'captopril', nom: 'Captopril', noms: ['captopril', 'lopril'], classes: ['iec'], grossesse: 'IEC : contre-indiqué pendant la grossesse' },
  { id: 'enalapril', nom: 'Énalapril', noms: ['enalapril', 'renitec'], classes: ['iec'], grossesse: 'IEC : contre-indiqué pendant la grossesse' },
  { id: 'lisinopril', nom: 'Lisinopril', noms: ['lisinopril', 'zestril'], classes: ['iec'], grossesse: 'IEC : contre-indiqué pendant la grossesse' },
  { id: 'losartan', nom: 'Losartan', noms: ['losartan', 'cozaar'], classes: ['ara2'], grossesse: 'sartan : contre-indiqué pendant la grossesse' },
  { id: 'hydrochlorothiazide', nom: 'Hydrochlorothiazide', noms: ['hydrochlorothiazide', 'esidrex'], classes: ['diuretique'] },
  { id: 'furosemide', nom: 'Furosémide', noms: ['furosemide', 'lasilix'], classes: ['diuretique'] },
  { id: 'prednisolone', nom: 'Prednisolone', noms: ['prednisolone', 'solupred'], classes: ['corticoide'] },
  { id: 'prednisone', nom: 'Prednisone', noms: ['prednisone', 'cortancyl'], classes: ['corticoide'] },
  { id: 'dexamethasone', nom: 'Dexaméthasone', noms: ['dexamethasone', 'dectancyl'], classes: ['corticoide'] },
  { id: 'tramadol', nom: 'Tramadol', noms: ['tramadol', 'topalgic', 'contramal', 'ixprim'], classes: ['opioide'], maxAdulteMgJour: 400, ageMin: { ans: 12, raison: 'déconseillé avant 12 ans' } },
  { id: 'codeine', nom: 'Codéine', noms: ['codeine', 'codoliprane', 'dafalgan codeine', 'efferalgan codeine'], classes: ['opioide'], ageMin: { ans: 12, raison: 'contre-indiquée avant 12 ans' } },
  { id: 'diazepam', nom: 'Diazépam', noms: ['diazepam', 'valium'], classes: ['benzodiazepine'] },
  { id: 'hydroxyde-alu', nom: 'Pansement gastrique', noms: ['maalox', 'gaviscon', 'hydroxyde d\'aluminium', 'phosphalugel'], classes: ['antiacide'] },
  { id: 'fer', nom: 'Fer', noms: ['fer', 'sulfate ferreux', 'tardyferon', 'fumafer', 'ferrostrane'], classes: ['fer'] },
  { id: 'glibenclamide', nom: 'Glibenclamide', noms: ['glibenclamide', 'daonil'], classes: ['sulfonylure'] },
  { id: 'fluconazole', nom: 'Fluconazole', noms: ['fluconazole', 'triflucan'], classes: ['antifongique-azole'] },
  { id: 'metoclopramide', nom: 'Métoclopramide', noms: ['metoclopramide', 'primperan'], classes: ['antiemetique'], maxAdulteMgJour: 30, ageMin: { ans: 1, raison: 'contre-indiqué avant 1 an' } },
]

/** Mots d'une allergie notée dans les antécédents → classes concernées. */
export const ALLERGIES: { mots: RegExp; classes: Classe[]; libelle: string }[] = [
  { mots: /penicill|amoxi|augmentin|clamoxyl|ampicill/, classes: ['penicilline'], libelle: 'pénicillines' },
  { mots: /cephalospor|ceftriax|rocephin|cefix/, classes: ['cephalosporine'], libelle: 'céphalosporines' },
  { mots: /sulfamid|bactrim|cotrimox/, classes: ['sulfamide'], libelle: 'sulfamides' },
  { mots: /\bains\b|anti-?inflammatoire|ibuprof|diclof|voltar/, classes: ['ains', 'aspirine'], libelle: 'anti-inflammatoires' },
  { mots: /aspirin/, classes: ['aspirine', 'ains'], libelle: 'aspirine' },
  { mots: /quinolon|ciproflox/, classes: ['fluoroquinolone'], libelle: 'fluoroquinolones' },
  { mots: /macrolid|erythromyc|azithro/, classes: ['macrolide'], libelle: 'macrolides' },
  { mots: /quinine/, classes: ['quinine'], libelle: 'quinine' },
  { mots: /codein|tramadol|morphin|opio/, classes: ['opioide'], libelle: 'opioïdes' },
  { mots: /metronid|flagyl/, classes: ['nitro-imidazole'], libelle: 'métronidazole' },
  { mots: /paracetamol|doliprane|efferalgan/, classes: ['paracetamol'], libelle: 'paracétamol' },
]

export type Gravite = 'danger' | 'attention'

/** Associations à signaler (entre classes de médicaments). */
export const INTERACTIONS: { a: Classe[]; b: Classe[]; gravite: Gravite; message: string }[] = [
  { a: ['ains', 'aspirine'], b: ['avk'], gravite: 'danger', message: 'anti-inflammatoire ou aspirine + anticoagulant : risque de saignement grave' },
  { a: ['nitro-imidazole', 'sulfamide', 'antifongique-azole', 'macrolide'], b: ['avk'], gravite: 'danger', message: 'renforce l\'effet de l\'anticoagulant : risque de saignement' },
  { a: ['quinine'], b: ['antipaludique-act'], gravite: 'danger', message: 'quinine + autre antipaludique : risque pour le cœur (troubles du rythme)' },
  { a: ['opioide'], b: ['benzodiazepine'], gravite: 'danger', message: 'opioïde + calmant : somnolence forte, risque de gêne respiratoire' },
  { a: ['ains'], b: ['aspirine'], gravite: 'attention', message: 'deux anti-inflammatoires (dont l\'aspirine) : risque d\'ulcère et de saignement' },
  { a: ['ains', 'aspirine'], b: ['corticoide'], gravite: 'attention', message: 'anti-inflammatoire + corticoïde : risque d\'ulcère de l\'estomac' },
  { a: ['ains'], b: ['iec', 'ara2', 'diuretique'], gravite: 'attention', message: 'anti-inflammatoire + traitement de la tension : risque pour les reins, tension moins bien contrôlée' },
  { a: ['fluoroquinolone', 'cycline'], b: ['antiacide', 'fer'], gravite: 'attention', message: 'l\'antibiotique est moins absorbé : prendre à 2 heures d\'écart' },
  { a: ['sulfamide', 'antifongique-azole'], b: ['sulfonylure'], gravite: 'attention', message: 'risque d\'hypoglycémie (sucre trop bas)' },
  { a: ['fluoroquinolone', 'macrolide'], b: ['quinine', 'antipaludique-act'], gravite: 'attention', message: 'risque pour le cœur (troubles du rythme)' },
]
