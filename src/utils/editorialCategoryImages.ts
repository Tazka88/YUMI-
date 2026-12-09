import airFryersImg from '../assets/images/brand_cat_air_fryers_1796838289044.jpg';
import machineCafeImg from '../assets/images/brand_cat_machine_cafe_1796838287383.jpg';
import aspirateursImg from '../assets/images/brand_cat_aspirateurs_1796838287833.jpg';
import bouilloiresImg from '../assets/images/brand_cat_bouilloires_1796838288695.jpg';
import fersRepasserImg from '../assets/images/brand_cat_fers_repasser_1796838288396.jpg';
import presseAgrumesImg from '../assets/images/brand_cat_presse_agrumes_1796838288207.jpg';
import microOndesImg from '../assets/images/brand_cat_micro_ondes_1796838288840.jpg';
import paniniToasterImg from '../assets/images/brand_cat_panini_toaster_1796838289246.jpg';
import mixeursBatteursImg from '../assets/images/brand_cat_mixeurs_batteurs_1796838305426.jpg';
import blendersImg from '../assets/images/brand_cat_blenders_1796838305903.jpg';
import petrinsImg from '../assets/images/brand_cat_petrins_1796838307985.jpg';
import outilsCoiffantsImg from '../assets/images/brand_cat_outils_coiffants_1796838306737.jpg';
import rasageEpilationImg from '../assets/images/brand_cat_rasage_epilation_1796838306753.jpg';
import casserolesPoelesImg from '../assets/images/brand_cat_casseroles_poeles_1796838306687.jpg';
import fourElectriqueImg from '../assets/images/brand_cat_four_electrique_1796838307576.jpg';
import chargeursPowerbanksImg from '../assets/images/brand_cat_chargeurs_powerbanks_1796838307469.jpg';
import ecouteursBluetoothImg from '../assets/images/brand_cat_ecouteurs_bluetooth_1796838325472.jpg';
import montresConnecteesImg from '../assets/images/brand_cat_montres_connectees_1796838325477.jpg';
import piscinesFournituresImg from '../assets/images/brand_cat_piscines_fournitures_1796838326313.jpg';
import accessoiresPhotoVideoImg from '../assets/images/brand_cat_accessoires_photo_video_1796838327069.jpg';
import accessoiresAutoImg from '../assets/images/brand_cat_accessoires_auto_1796838325781.jpg';
import chauffeBainImg from '../assets/images/brand_cat_chauffe_bain_1796838326698.jpg';
import modemsImg from '../assets/images/brand_cat_modems_1796838366232.jpg';
import sacsCouchageImg from '../assets/images/brand_cat_sacs_couchage_1796838366261.jpg';
import outillageImg from '../assets/images/brand_cat_outillage_1796838860528.jpg';

import fallbackElectromenagerImg from '../assets/images/cat_electromenager_1793875331132.jpg';
import fallbackMaisonImg from '../assets/images/cat_maison_bureau_1793875346271.jpg';
import fallbackInformatiqueImg from '../assets/images/cat_informatique_1793875347028.jpg';
import fallbackModeImg from '../assets/images/cat_mode_fashion_1793875330679.jpg';
import fallbackTelephonieImg from '../assets/images/cat_telephonie_1793875329557.jpg';
import fallbackBeauteImg from '../assets/images/cat_beaute_sante_1793875331075.jpg';
import fallbackSportsImg from '../assets/images/cat_sports_loisirs_1793875347173.jpg';
import fallbackAutoImg from '../assets/images/cat_auto_moto_1793875348320.jpg';

export const EDITORIAL_CATEGORY_IMAGES: Record<string, string> = {
  // Électroménager cuisine & entretien
  'air-fryers': airFryersImg,
  'machine-a-cafe': machineCafeImg,
  'cafe-the-expresso': machineCafeImg,
  'aspirateurs': aspirateursImg,
  'fournitures-de-nettoyage': aspirateursImg,
  'bouilloires': bouilloiresImg,
  'fers-a-repasser': fersRepasserImg,
  'presse-agrumes': presseAgrumesImg,
  'micro-ondes': microOndesImg,
  'panini-toaster': paniniToasterImg,
  'mixeurs-batteurs': mixeursBatteursImg,
  'blenders': blendersImg,
  'petrins': petrinsImg,
  'four-electrique': fourElectriqueImg,
  'chauffe-bain': chauffeBainImg,
  'machines-a-laver': fallbackElectromenagerImg,

  // Cuisson & Maison
  'casseroles-poeles': casserolesPoelesImg,
  'cocotte': casserolesPoelesImg,
  'ustensiles-de-cuisine': casserolesPoelesImg,
  'couteaux-accessoires': casserolesPoelesImg,
  'rangements-organisation': fallbackMaisonImg,
  'stockage-et-organisation': fallbackMaisonImg,
  'salle-de-bain': fallbackMaisonImg,
  'luminaires-eclairage': fallbackMaisonImg,
  'decoration': fallbackMaisonImg,
  'piscines-et-fournitures': piscinesFournituresImg,

  // Beauté, Coiffure & Rasage
  'outils-et-appareils-coiffants': outilsCoiffantsImg,
  'rasage-et-epilation': rasageEpilationImg,
  'epilation-et-rasage': rasageEpilationImg,

  // High-Tech, Téléphonie & Réseaux
  'chargeurs': chargeursPowerbanksImg,
  'powerbanks': chargeursPowerbanksImg,
  'cables': chargeursPowerbanksImg,
  'ecouteurs-bluetooth': ecouteursBluetoothImg,
  'montres-connectees': montresConnecteesImg,
  'accessoires-photo-video': accessoiresPhotoVideoImg,
  'accessoires-automobiles': accessoiresAutoImg,
  'modems': modemsImg,
  'claviers-souris-pc': fallbackInformatiqueImg,
  'telephones-sans-fil': fallbackTelephonieImg,
  'telephones-filaires': fallbackTelephonieImg,

  // Mode, Sport & Plein air
  'chaussures': fallbackModeImg,
  'sacs-de-couchage': sacsCouchageImg,
};

export function getEditorialCategoryImage(slug?: string | null, name?: string | null): string | null {
  const s = (slug || '').toLowerCase().trim();
  if (s && EDITORIAL_CATEGORY_IMAGES[s]) {
    return EDITORIAL_CATEGORY_IMAGES[s];
  }

  const text = `${s} ${(name || '').toLowerCase()}`;
  if (/air.?fryer|friteuse/.test(text)) return airFryersImg;
  if (/caf[eé]|expresso/.test(text)) return machineCafeImg;
  if (/aspirateur|nettoy/.test(text)) return aspirateursImg;
  if (/bouilloire/.test(text)) return bouilloiresImg;
  if (/fer|repass|d[eé]froiss/.test(text)) return fersRepasserImg;
  if (/agrum|jus/.test(text)) return presseAgrumesImg;
  if (/micro.?onde/.test(text)) return microOndesImg;
  if (/panini|toast|grill/.test(text)) return paniniToasterImg;
  if (/mixeur|batteur|hachoir/.test(text)) return mixeursBatteursImg;
  if (/blender|smoothie/.test(text)) return blendersImg;
  if (/p[eé]trin|robot/.test(text)) return petrinsImg;
  if (/four/.test(text)) return fourElectriqueImg;
  if (/chauffe/.test(text)) return chauffeBainImg;
  if (/coiff|s[eè]che|lisseur/.test(text)) return outilsCoiffantsImg;
  if (/rasoir|tondeuse|[eé]pil/.test(text)) return rasageEpilationImg;
  if (/casserole|po[eê]le|cocotte|marmite|cuisine/.test(text)) return casserolesPoelesImg;
  if (/chargeur|powerbank|batterie|c[aâ]ble/.test(text)) return chargeursPowerbanksImg;
  if (/[eé]couteur|casque|audio/.test(text)) return ecouteursBluetoothImg;
  if (/montre|watch/.test(text)) return montresConnecteesImg;
  if (/piscine|jardin/.test(text)) return piscinesFournituresImg;
  if (/outillage|bricolage|perceuse|visseuse/.test(text)) return outillageImg;
  if (/photo|vid[eé]o|tr[eé]pied|cam/.test(text)) return accessoiresPhotoVideoImg;
  if (/auto|moto|voiture/.test(text)) return fallbackAutoImg;
  if (/modem|routeur|r[eé]seau|pc|info/.test(text)) return modemsImg;
  if (/couchage|camping|tente|sport/.test(text)) return fallbackSportsImg;
  if (/beaut[eé]|soin|sant[eé]/.test(text)) return fallbackBeauteImg;
  if (/t[eé]l[eé]phone|tablette/.test(text)) return fallbackTelephonieImg;
  if (/mode|chaussure|v[eê]tement/.test(text)) return fallbackModeImg;
  if (/maison|d[eé]co|bureau/.test(text)) return fallbackMaisonImg;

  return fallbackElectromenagerImg;
}
