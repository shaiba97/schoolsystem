/**
 * Every country the platform sells into, with its international dialling code.
 *
 * The list is shared by the tenant creation wizard (system) and the public
 * subscribe page (landingpage) so a phone number is never limited to a few
 * countries. It must stay in step with the backend's market table, which
 * decides the currency and the timezone of a new tenant.
 */

export type PlatformMarket = {
  iso: string;
  phoneCode: string;
  country: string;
  currency: string;
  timezone: string;
};

export const MARKETS: PlatformMarket[] = [
  { iso: "DZ", phoneCode: "+213", country: "Algeria", currency: "DZD", timezone: "Africa/Algiers" },
  { iso: "AO", phoneCode: "+244", country: "Angola", currency: "AOA", timezone: "Africa/Luanda" },
  { iso: "BJ", phoneCode: "+229", country: "Benin", currency: "XOF", timezone: "Africa/Porto-Novo" },
  { iso: "BW", phoneCode: "+267", country: "Botswana", currency: "BWP", timezone: "Africa/Gaborone" },
  { iso: "BF", phoneCode: "+226", country: "Burkina Faso", currency: "XOF", timezone: "Africa/Ouagadougou" },
  { iso: "BI", phoneCode: "+257", country: "Burundi", currency: "BIF", timezone: "Africa/Bujumbura" },
  { iso: "CV", phoneCode: "+238", country: "Cabo Verde", currency: "CVE", timezone: "Atlantic/Cape_Verde" },
  { iso: "CM", phoneCode: "+237", country: "Cameroon", currency: "XAF", timezone: "Africa/Douala" },
  { iso: "CF", phoneCode: "+236", country: "Central African Republic", currency: "XAF", timezone: "Africa/Bangui" },
  { iso: "TD", phoneCode: "+235", country: "Chad", currency: "XAF", timezone: "Africa/Ndjamena" },
  { iso: "KM", phoneCode: "+269", country: "Comoros", currency: "KMF", timezone: "Indian/Comoro" },
  { iso: "CG", phoneCode: "+242", country: "Congo", currency: "XAF", timezone: "Africa/Brazzaville" },
  { iso: "CD", phoneCode: "+243", country: "Democratic Republic of the Congo", currency: "CDF", timezone: "Africa/Kinshasa" },
  { iso: "CI", phoneCode: "+225", country: "Côte d'Ivoire", currency: "XOF", timezone: "Africa/Abidjan" },
  { iso: "DJ", phoneCode: "+253", country: "Djibouti", currency: "DJF", timezone: "Africa/Djibouti" },
  { iso: "EG", phoneCode: "+20", country: "Egypt", currency: "EGP", timezone: "Africa/Cairo" },
  { iso: "GQ", phoneCode: "+240", country: "Equatorial Guinea", currency: "XAF", timezone: "Africa/Malabo" },
  { iso: "ER", phoneCode: "+291", country: "Eritrea", currency: "ERN", timezone: "Africa/Asmara" },
  { iso: "SZ", phoneCode: "+268", country: "Eswatini", currency: "SZL", timezone: "Africa/Mbabane" },
  { iso: "ET", phoneCode: "+251", country: "Ethiopia", currency: "ETB", timezone: "Africa/Addis_Ababa" },
  { iso: "GA", phoneCode: "+241", country: "Gabon", currency: "XAF", timezone: "Africa/Libreville" },
  { iso: "GM", phoneCode: "+220", country: "Gambia", currency: "GMD", timezone: "Africa/Banjul" },
  { iso: "GH", phoneCode: "+233", country: "Ghana", currency: "GHS", timezone: "Africa/Accra" },
  { iso: "GN", phoneCode: "+224", country: "Guinea", currency: "GNF", timezone: "Africa/Conakry" },
  { iso: "GW", phoneCode: "+245", country: "Guinea-Bissau", currency: "XOF", timezone: "Africa/Bissau" },
  { iso: "KE", phoneCode: "+254", country: "Kenya", currency: "KES", timezone: "Africa/Nairobi" },
  { iso: "LS", phoneCode: "+266", country: "Lesotho", currency: "LSL", timezone: "Africa/Maseru" },
  { iso: "LR", phoneCode: "+231", country: "Liberia", currency: "LRD", timezone: "Africa/Monrovia" },
  { iso: "LY", phoneCode: "+218", country: "Libya", currency: "LYD", timezone: "Africa/Tripoli" },
  { iso: "MG", phoneCode: "+261", country: "Madagascar", currency: "MGA", timezone: "Indian/Antananarivo" },
  { iso: "MW", phoneCode: "+265", country: "Malawi", currency: "MWK", timezone: "Africa/Blantyre" },
  { iso: "ML", phoneCode: "+223", country: "Mali", currency: "XOF", timezone: "Africa/Bamako" },
  { iso: "MR", phoneCode: "+222", country: "Mauritania", currency: "MRU", timezone: "Africa/Nouakchott" },
  { iso: "MU", phoneCode: "+230", country: "Mauritius", currency: "MUR", timezone: "Indian/Mauritius" },
  { iso: "MA", phoneCode: "+212", country: "Morocco", currency: "MAD", timezone: "Africa/Casablanca" },
  { iso: "MZ", phoneCode: "+258", country: "Mozambique", currency: "MZN", timezone: "Africa/Maputo" },
  { iso: "NA", phoneCode: "+264", country: "Namibia", currency: "NAD", timezone: "Africa/Windhoek" },
  { iso: "NE", phoneCode: "+227", country: "Niger", currency: "XOF", timezone: "Africa/Niamey" },
  { iso: "NG", phoneCode: "+234", country: "Nigeria", currency: "NGN", timezone: "Africa/Lagos" },
  { iso: "RW", phoneCode: "+250", country: "Rwanda", currency: "RWF", timezone: "Africa/Kigali" },
  { iso: "ST", phoneCode: "+239", country: "São Tomé and Príncipe", currency: "STN", timezone: "Africa/Sao_Tome" },
  { iso: "SN", phoneCode: "+221", country: "Senegal", currency: "XOF", timezone: "Africa/Dakar" },
  { iso: "SC", phoneCode: "+248", country: "Seychelles", currency: "SCR", timezone: "Indian/Mahe" },
  { iso: "SL", phoneCode: "+232", country: "Sierra Leone", currency: "SLE", timezone: "Africa/Freetown" },
  { iso: "SO", phoneCode: "+252", country: "Somalia", currency: "SOS", timezone: "Africa/Mogadishu" },
  { iso: "ZA", phoneCode: "+27", country: "South Africa", currency: "ZAR", timezone: "Africa/Johannesburg" },
  { iso: "SS", phoneCode: "+211", country: "South Sudan", currency: "SSP", timezone: "Africa/Juba" },
  { iso: "SD", phoneCode: "+249", country: "Sudan", currency: "SDG", timezone: "Africa/Khartoum" },
  { iso: "TZ", phoneCode: "+255", country: "Tanzania", currency: "TZS", timezone: "Africa/Dar_es_Salaam" },
  { iso: "TG", phoneCode: "+228", country: "Togo", currency: "XOF", timezone: "Africa/Lome" },
  { iso: "TN", phoneCode: "+216", country: "Tunisia", currency: "TND", timezone: "Africa/Tunis" },
  { iso: "UG", phoneCode: "+256", country: "Uganda", currency: "UGX", timezone: "Africa/Kampala" },
  { iso: "ZM", phoneCode: "+260", country: "Zambia", currency: "ZMW", timezone: "Africa/Lusaka" },
  { iso: "ZW", phoneCode: "+263", country: "Zimbabwe", currency: "ZWG", timezone: "Africa/Harare" },
  { iso: "SA", phoneCode: "+966", country: "Saudi Arabia", currency: "SAR", timezone: "Asia/Riyadh" },
  { iso: "AE", phoneCode: "+971", country: "United Arab Emirates", currency: "AED", timezone: "Asia/Dubai" },
  { iso: "QA", phoneCode: "+974", country: "Qatar", currency: "QAR", timezone: "Asia/Qatar" },
  { iso: "KW", phoneCode: "+965", country: "Kuwait", currency: "KWD", timezone: "Asia/Kuwait" },
  { iso: "BH", phoneCode: "+973", country: "Bahrain", currency: "BHD", timezone: "Asia/Bahrain" },
  { iso: "OM", phoneCode: "+968", country: "Oman", currency: "OMR", timezone: "Asia/Muscat" },
];

/** Pick the dialling code that matches the country the school or admin lives in. */
export function phoneCodeFor(iso: string | undefined): string {
  return MARKETS.find((market) => market.iso === iso)?.phoneCode ?? "";
}