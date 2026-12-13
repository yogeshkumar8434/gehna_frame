import type { StaticImageData } from "next/image";
import type { JewelleryCategoryId } from "@/lib/agent/photo-options";
import type { StyleId } from "@/lib/agent/photography-styles";
import necklaceModernElegant from "@/assets/style-previews/necklace/modern_elegant.webp";
import necklaceRoyalRajasthan from "@/assets/style-previews/necklace/royal_rajasthan.webp";
import necklaceBridalHeritage from "@/assets/style-previews/necklace/bridal_heritage.webp";
import necklaceCinematicLuxury from "@/assets/style-previews/necklace/cinematic_luxury.webp";
import necklaceQuietLuxury from "@/assets/style-previews/necklace/quiet_luxury.webp";
import necklaceSignatureStudio from "@/assets/style-previews/necklace/signature_studio.webp";
import earringsModernElegant from "@/assets/style-previews/earrings/modern_elegant.webp";
import earringsRoyalRajasthan from "@/assets/style-previews/earrings/royal_rajasthan.webp";
import earringsBridalHeritage from "@/assets/style-previews/earrings/bridal_heritage.webp";
import earringsCinematicLuxury from "@/assets/style-previews/earrings/cinematic_luxury.webp";
import earringsQuietLuxury from "@/assets/style-previews/earrings/quiet_luxury.webp";
import earringsSignatureStudio from "@/assets/style-previews/earrings/signature_studio.webp";
import ringModernElegant from "@/assets/style-previews/ring/modern_elegant.webp";
import ringRoyalRajasthan from "@/assets/style-previews/ring/royal_rajasthan.webp";
import ringBridalHeritage from "@/assets/style-previews/ring/bridal_heritage.webp";
import ringCinematicLuxury from "@/assets/style-previews/ring/cinematic_luxury.webp";
import ringQuietLuxury from "@/assets/style-previews/ring/quiet_luxury.webp";
import ringSignatureStudio from "@/assets/style-previews/ring/signature_studio.webp";
import banglesModernElegant from "@/assets/style-previews/bangles/modern_elegant.webp";
import banglesRoyalRajasthan from "@/assets/style-previews/bangles/royal_rajasthan.webp";
import banglesBridalHeritage from "@/assets/style-previews/bangles/bridal_heritage.webp";
import banglesCinematicLuxury from "@/assets/style-previews/bangles/cinematic_luxury.webp";
import banglesQuietLuxury from "@/assets/style-previews/bangles/quiet_luxury.webp";
import banglesSignatureStudio from "@/assets/style-previews/bangles/signature_studio.webp";
import braceletModernElegant from "@/assets/style-previews/bracelet/modern_elegant.webp";
import braceletRoyalRajasthan from "@/assets/style-previews/bracelet/royal_rajasthan.webp";
import braceletBridalHeritage from "@/assets/style-previews/bracelet/bridal_heritage.webp";
import braceletCinematicLuxury from "@/assets/style-previews/bracelet/cinematic_luxury.webp";
import braceletQuietLuxury from "@/assets/style-previews/bracelet/quiet_luxury.webp";
import braceletSignatureStudio from "@/assets/style-previews/bracelet/signature_studio.webp";
import pendantModernElegant from "@/assets/style-previews/pendant/modern_elegant.webp";
import pendantRoyalRajasthan from "@/assets/style-previews/pendant/royal_rajasthan.webp";
import pendantBridalHeritage from "@/assets/style-previews/pendant/bridal_heritage.webp";
import pendantCinematicLuxury from "@/assets/style-previews/pendant/cinematic_luxury.webp";
import pendantQuietLuxury from "@/assets/style-previews/pendant/quiet_luxury.webp";
import pendantSignatureStudio from "@/assets/style-previews/pendant/signature_studio.webp";
import setModernElegant from "@/assets/style-previews/set/modern_elegant.webp";
import setRoyalRajasthan from "@/assets/style-previews/set/royal_rajasthan.webp";
import setBridalHeritage from "@/assets/style-previews/set/bridal_heritage.webp";
import setCinematicLuxury from "@/assets/style-previews/set/cinematic_luxury.webp";
import setQuietLuxury from "@/assets/style-previews/set/quiet_luxury.webp";
import setSignatureStudio from "@/assets/style-previews/set/signature_studio.webp";
import maangTikkaModernElegant from "@/assets/style-previews/maang_tikka/modern_elegant.webp";
import maangTikkaRoyalRajasthan from "@/assets/style-previews/maang_tikka/royal_rajasthan.webp";
import maangTikkaBridalHeritage from "@/assets/style-previews/maang_tikka/bridal_heritage.webp";
import maangTikkaCinematicLuxury from "@/assets/style-previews/maang_tikka/cinematic_luxury.webp";
import maangTikkaQuietLuxury from "@/assets/style-previews/maang_tikka/quiet_luxury.webp";
import maangTikkaSignatureStudio from "@/assets/style-previews/maang_tikka/signature_studio.webp";
import noseRingModernElegant from "@/assets/style-previews/nose_ring/modern_elegant.webp";
import noseRingRoyalRajasthan from "@/assets/style-previews/nose_ring/royal_rajasthan.webp";
import noseRingBridalHeritage from "@/assets/style-previews/nose_ring/bridal_heritage.webp";
import noseRingCinematicLuxury from "@/assets/style-previews/nose_ring/cinematic_luxury.webp";
import noseRingQuietLuxury from "@/assets/style-previews/nose_ring/quiet_luxury.webp";
import noseRingSignatureStudio from "@/assets/style-previews/nose_ring/signature_studio.webp";
import ankletModernElegant from "@/assets/style-previews/anklet/modern_elegant.webp";
import ankletRoyalRajasthan from "@/assets/style-previews/anklet/royal_rajasthan.webp";
import ankletBridalHeritage from "@/assets/style-previews/anklet/bridal_heritage.webp";
import ankletCinematicLuxury from "@/assets/style-previews/anklet/cinematic_luxury.webp";
import ankletQuietLuxury from "@/assets/style-previews/anklet/quiet_luxury.webp";
import ankletSignatureStudio from "@/assets/style-previews/anklet/signature_studio.webp";
import mangalsutraModernElegant from "@/assets/style-previews/mangalsutra/modern_elegant.webp";
import mangalsutraRoyalRajasthan from "@/assets/style-previews/mangalsutra/royal_rajasthan.webp";
import mangalsutraBridalHeritage from "@/assets/style-previews/mangalsutra/bridal_heritage.webp";
import mangalsutraCinematicLuxury from "@/assets/style-previews/mangalsutra/cinematic_luxury.webp";
import mangalsutraQuietLuxury from "@/assets/style-previews/mangalsutra/quiet_luxury.webp";
import mangalsutraSignatureStudio from "@/assets/style-previews/mangalsutra/signature_studio.webp";

/**
 * Style samples for each jewellery type, so a customer who picks "Nose ring"
 * sees a nose ring in every style. Original AI samples made from text prompts
 * only (`npm run previews:categories`). "other" uses the generic samples in
 * ./style-previews.ts.
 */
export const CATEGORY_STYLE_PREVIEWS: Record<Exclude<JewelleryCategoryId, "other">, Record<StyleId, StaticImageData>> = {
  necklace: {
    modern_elegant: necklaceModernElegant,
    royal_rajasthan: necklaceRoyalRajasthan,
    bridal_heritage: necklaceBridalHeritage,
    cinematic_luxury: necklaceCinematicLuxury,
    quiet_luxury: necklaceQuietLuxury,
    signature_studio: necklaceSignatureStudio,
  },
  earrings: {
    modern_elegant: earringsModernElegant,
    royal_rajasthan: earringsRoyalRajasthan,
    bridal_heritage: earringsBridalHeritage,
    cinematic_luxury: earringsCinematicLuxury,
    quiet_luxury: earringsQuietLuxury,
    signature_studio: earringsSignatureStudio,
  },
  ring: {
    modern_elegant: ringModernElegant,
    royal_rajasthan: ringRoyalRajasthan,
    bridal_heritage: ringBridalHeritage,
    cinematic_luxury: ringCinematicLuxury,
    quiet_luxury: ringQuietLuxury,
    signature_studio: ringSignatureStudio,
  },
  bangles: {
    modern_elegant: banglesModernElegant,
    royal_rajasthan: banglesRoyalRajasthan,
    bridal_heritage: banglesBridalHeritage,
    cinematic_luxury: banglesCinematicLuxury,
    quiet_luxury: banglesQuietLuxury,
    signature_studio: banglesSignatureStudio,
  },
  bracelet: {
    modern_elegant: braceletModernElegant,
    royal_rajasthan: braceletRoyalRajasthan,
    bridal_heritage: braceletBridalHeritage,
    cinematic_luxury: braceletCinematicLuxury,
    quiet_luxury: braceletQuietLuxury,
    signature_studio: braceletSignatureStudio,
  },
  pendant: {
    modern_elegant: pendantModernElegant,
    royal_rajasthan: pendantRoyalRajasthan,
    bridal_heritage: pendantBridalHeritage,
    cinematic_luxury: pendantCinematicLuxury,
    quiet_luxury: pendantQuietLuxury,
    signature_studio: pendantSignatureStudio,
  },
  set: {
    modern_elegant: setModernElegant,
    royal_rajasthan: setRoyalRajasthan,
    bridal_heritage: setBridalHeritage,
    cinematic_luxury: setCinematicLuxury,
    quiet_luxury: setQuietLuxury,
    signature_studio: setSignatureStudio,
  },
  maang_tikka: {
    modern_elegant: maangTikkaModernElegant,
    royal_rajasthan: maangTikkaRoyalRajasthan,
    bridal_heritage: maangTikkaBridalHeritage,
    cinematic_luxury: maangTikkaCinematicLuxury,
    quiet_luxury: maangTikkaQuietLuxury,
    signature_studio: maangTikkaSignatureStudio,
  },
  nose_ring: {
    modern_elegant: noseRingModernElegant,
    royal_rajasthan: noseRingRoyalRajasthan,
    bridal_heritage: noseRingBridalHeritage,
    cinematic_luxury: noseRingCinematicLuxury,
    quiet_luxury: noseRingQuietLuxury,
    signature_studio: noseRingSignatureStudio,
  },
  anklet: {
    modern_elegant: ankletModernElegant,
    royal_rajasthan: ankletRoyalRajasthan,
    bridal_heritage: ankletBridalHeritage,
    cinematic_luxury: ankletCinematicLuxury,
    quiet_luxury: ankletQuietLuxury,
    signature_studio: ankletSignatureStudio,
  },
  mangalsutra: {
    modern_elegant: mangalsutraModernElegant,
    royal_rajasthan: mangalsutraRoyalRajasthan,
    bridal_heritage: mangalsutraBridalHeritage,
    cinematic_luxury: mangalsutraCinematicLuxury,
    quiet_luxury: mangalsutraQuietLuxury,
    signature_studio: mangalsutraSignatureStudio,
  },
};
