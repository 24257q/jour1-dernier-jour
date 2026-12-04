import type { Locale } from "./config";
import type { Dict } from "./dictionaries/fr";

/**
 * « Lecture facile » (FALC : facile à lire et à comprendre).
 * Pour les textes que lit d'abord un nouvel arrivant, une version écrite
 * selon les règles du FALC : une idée par phrase, une phrase par ligne,
 * des mots courants, pas d'abréviation, le lecteur s'adresse à « vous ».
 * Clé : le chemin du texte dans le dictionnaire (« onboarding.lede »).
 * Les paramètres ({name}, {date}…) sont les mêmes que dans le texte d'origine.
 */

/** Tous les chemins de textes du dictionnaire (« login.lede », « notif.welcome.body »…). */
type Paths<T, P extends string = ""> = T extends string
  ? P
  : T extends readonly unknown[]
    ? never
    : { [K in keyof T & string]: Paths<T[K], P extends "" ? K : `${P}.${K}`> }[keyof T & string];

export type TextPath = Paths<Dict>;
type EasyTexts = Partial<Record<TextPath, string>>;

const fr: EasyTexts = {
  "home.lede":
    "Cette application suit votre compte du premier jour au dernier jour.\nVous voyez toujours où en est votre compte.\nVous voyez ce que vous devez faire.",
  "login.lede": "Écrivez votre adresse e-mail de travail.\nÉcrivez votre mot de passe.\nAppuyez sur « Se connecter ».",
  "login.newcomer":
    "Vous êtes nouveau dans l'entreprise ?\nLes ressources humaines vous donnent un lien.\nOuvrez ce lien pour choisir votre mot de passe.",
  "roles.EMPLOYEE.you": "Ici, vous voyez toutes les étapes de votre travail dans l'entreprise.",
  "activation.lede":
    "Votre compte est prêt.\nChoisissez un mot de passe.\nVous seul connaissez ce mot de passe.\nEnsuite, l'application vous montre les étapes pour bien commencer.",
  "activation.invalidText":
    "Ce lien ne marche plus.\nIl a déjà servi, ou il est trop vieux.\nDemandez un nouveau lien aux ressources humaines.",
  "password.hint":
    "Votre mot de passe doit avoir au moins 10 lettres ou chiffres.\nConseil : choisissez une petite phrase facile à retenir.",
  "onboarding.lede":
    "Votre compte marche.\nVoici les étapes pour bien commencer.\nPrenez votre temps.\nQuand une étape est finie, appuyez sur « Marquer comme terminée ».\nÀ la fin, votre manager est prévenu.",
  "onboarding.finished": "Bravo ! Vous avez fini toutes les étapes.\nVotre manager est prévenu.",
  "onboarding.steps.login.text":
    "Vous avez choisi votre mot de passe.\nCette étape est déjà faite.\nPour vous connecter, votre identifiant est : {email}.",
  "onboarding.steps.mfa.title": "Protéger votre compte avec votre téléphone",
  "onboarding.steps.mfa.text":
    "Installez une application de sécurité sur votre téléphone.\nÀ chaque connexion, elle vous donne un code.\nAinsi, personne d'autre ne peut entrer dans votre compte.",
  "onboarding.steps.equipment.text": "Allez voir l'équipe informatique.\nElle vous donne votre matériel : {equipment}.",
  "onboarding.steps.equipmentNone.text":
    "Personne n'a demandé de matériel pour vous.\nVous avez besoin de quelque chose ?\nDemandez à l'équipe informatique.",
  "onboarding.steps.charter.title": "Lire les règles de l'informatique",
  "onboarding.steps.charter.text":
    "Ce document explique comment utiliser les ordinateurs et les logiciels.\nIl explique aussi comment protéger les informations.",
  "onboarding.steps.manager.text": "Votre manager s'appelle {manager}.\nPrenez un rendez-vous avec votre manager pour vous présenter.",
  "dashboard.leavingText":
    "Vous allez quitter l'entreprise.\nLe {closeAt}, votre compte sera fermé.\nAvant cette date, gardez une copie de vos documents personnels.\nAvant cette date, donnez vos dossiers à vos collègues.\nLe {deleteAt}, vos informations seront effacées pour toujours.",
  "notif.welcome.body":
    "Votre compte marche.\nVotre identifiant est : {email}.\nVous commencez le {start}.\nOuvrez « Mon accueil » pour voir les étapes.",
  "notif.myDeparture.body":
    "Votre compte sera fermé le {closeAt}.\nQuelques jours avant, vous recevrez un message pour vous le rappeler.",
  "notif.myCloseReminder.body":
    "Votre compte sera fermé le {closeAt}.\nAvant cette date, gardez une copie de vos documents personnels.",
};

const en: EasyTexts = {
  "home.lede":
    "This app follows your account from your first day to your last day.\nYou can always see where your account is.\nYou can see what you need to do.",
  "login.lede": "Write your work email address.\nWrite your password.\nPress “Sign in”.",
  "login.newcomer":
    "Are you new at the company?\nHuman resources give you a link.\nOpen this link to choose your password.",
  "roles.EMPLOYEE.you": "Here, you can see all the steps of your work at the company.",
  "activation.lede":
    "Your account is ready.\nChoose a password.\nOnly you know this password.\nThen, the app shows you the steps to start well.",
  "activation.invalidText":
    "This link does not work any more.\nIt has already been used, or it is too old.\nAsk human resources for a new link.",
  "password.hint":
    "Your password must have at least 10 letters or numbers.\nTip: choose a short sentence that is easy to remember.",
  "onboarding.lede":
    "Your account works.\nHere are the steps to start well.\nTake your time.\nWhen a step is finished, press “Mark as done”.\nAt the end, your manager is told.",
  "onboarding.finished": "Well done! You have finished all the steps.\nYour manager is told.",
  "onboarding.steps.login.text":
    "You have chosen your password.\nThis step is already done.\nTo log in, your username is: {email}.",
  "onboarding.steps.mfa.title": "Protect your account with your phone",
  "onboarding.steps.mfa.text":
    "Install a security app on your phone.\nEach time you log in, it gives you a code.\nThis way, nobody else can get into your account.",
  "onboarding.steps.equipment.text": "Go and see the IT team.\nThey give you your equipment: {equipment}.",
  "onboarding.steps.equipmentNone.text":
    "Nobody asked for equipment for you.\nDo you need something?\nAsk the IT team.",
  "onboarding.steps.charter.title": "Read the computer rules",
  "onboarding.steps.charter.text":
    "This document explains how to use computers and software.\nIt also explains how to protect information.",
  "onboarding.steps.manager.text": "Your manager is called {manager}.\nMake an appointment with your manager to introduce yourself.",
  "dashboard.leavingText":
    "You are going to leave the company.\nOn {closeAt}, your account will be closed.\nBefore this date, keep a copy of your personal documents.\nBefore this date, give your files to your colleagues.\nOn {deleteAt}, your information will be deleted forever.",
  "notif.welcome.body":
    "Your account works.\nYour username is: {email}.\nYou start on {start}.\nOpen “My onboarding” to see the steps.",
  "notif.myDeparture.body": "Your account will be closed on {closeAt}.\nA few days before, you will get a message to remind you.",
  "notif.myCloseReminder.body":
    "Your account will be closed on {closeAt}.\nBefore this date, keep a copy of your personal documents.",
};

const ar: EasyTexts = {
  "home.lede": "هذا التطبيق يتابع حسابك من أول يوم إلى آخر يوم.\nترى دائمًا أين وصل حسابك.\nترى ما يجب عليك فعله.",
  "login.lede": "اكتب بريدك الإلكتروني في العمل.\nاكتب كلمة السر.\nاضغط على «دخول».",
  "login.newcomer": "هل أنت جديد في الشركة؟\nالموارد البشرية تعطيك رابطًا.\nافتح هذا الرابط لتختار كلمة السر.",
  "roles.EMPLOYEE.you": "هنا ترى كل مراحل عملك في الشركة.",
  "activation.lede": "حسابك جاهز.\nاختر كلمة سر.\nأنت وحدك تعرف كلمة السر هذه.\nبعد ذلك، يُريك التطبيق الخطوات لتبدأ جيدًا.",
  "activation.invalidText": "هذا الرابط لم يعد يعمل.\nاستُعمل من قبل، أو أصبح قديمًا.\nاطلب رابطًا جديدًا من الموارد البشرية.",
  "password.hint": "كلمة السر يجب أن تكون 10 حروف أو أرقام على الأقل.\nنصيحة: اختر جملة قصيرة يسهل تذكّرها.",
  "onboarding.lede":
    "حسابك يعمل.\nهذه هي الخطوات لتبدأ جيدًا.\nخذ وقتك.\nعندما تنتهي من خطوة، اضغط على «تحديد كمكتملة».\nفي النهاية، يصل خبر إلى مسؤولك.",
  "onboarding.finished": "أحسنت! أنهيت كل الخطوات.\nوصل الخبر إلى مسؤولك.",
  "onboarding.steps.login.text": "اخترت كلمة السر.\nهذه الخطوة منجزة.\nللدخول، معرّفك هو: {email}",
  "onboarding.steps.mfa.title": "احمِ حسابك بهاتفك",
  "onboarding.steps.mfa.text": "ثبّت تطبيق أمان على هاتفك.\nفي كل دخول، يعطيك رمزًا.\nهكذا لا يستطيع أحد غيرك دخول حسابك.",
  "onboarding.steps.equipment.text": "اذهب إلى فريق المعلوماتية.\nسيعطيك معداتك: {equipment}.",
  "onboarding.steps.equipmentNone.text": "لم يطلب أحد معدات لك.\nهل تحتاج شيئًا؟\nاسأل فريق المعلوماتية.",
  "onboarding.steps.charter.title": "اقرأ قواعد استعمال الحاسوب",
  "onboarding.steps.charter.text": "هذه الوثيقة تشرح كيف تستعمل الحواسيب والبرامج.\nوتشرح أيضًا كيف تحمي المعلومات.",
  "onboarding.steps.manager.text": "اسم مسؤولك: {manager}\nخذ موعدًا مع مسؤولك لتتعرّف عليه.",
  "dashboard.leavingText":
    "ستغادر الشركة.\nيوم {closeAt} يُغلق حسابك.\nقبل هذا اليوم، احتفظ بنسخة من وثائقك الشخصية.\nقبل هذا اليوم، سلّم ملفاتك لزملائك.\nيوم {deleteAt} تُحذف معلوماتك نهائيًا.",
  "notif.welcome.body": "حسابك يعمل.\nمعرّفك هو: {email}\nتبدأ العمل يوم {start}.\nافتح «استقبالي» لترى الخطوات.",
  "notif.myDeparture.body": "يُغلق حسابك يوم {closeAt}.\nقبل ذلك بأيام، تصلك رسالة لتذكّرك.",
  "notif.myCloseReminder.body": "يُغلق حسابك يوم {closeAt}.\nقبل هذا اليوم، احتفظ بنسخة من وثائقك الشخصية.",
};

export const EASY: Record<Locale, EasyTexts> = { fr, en, ar };
