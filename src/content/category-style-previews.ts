import type { StaticImageData } from "next/image";
import type { JewelleryCategoryId } from "@/lib/agent/photo-options";
import type { StyleId } from "@/lib/agent/photography-styles";
import necklaceModernElegant from "@/assets/style-previews/necklace/necklace__modern_elegant.webp";
import necklaceRoyalRajasthan from "@/assets/style-previews/necklace/necklace__royal_rajasthan.webp";
import necklaceBridalHeritage from "@/assets/style-previews/necklace/necklace__bridal_heritage.webp";
import necklaceCinematicLuxury from "@/assets/style-previews/necklace/necklace__cinematic_luxury.webp";
import necklaceQuietLuxury from "@/assets/style-previews/necklace/necklace__quiet_luxury.webp";
import necklaceSignatureStudio from "@/assets/style-previews/necklace/necklace__signature_studio.webp";
import earringsModernElegant from "@/assets/style-previews/earrings/earrings__modern_elegant.webp";
import earringsRoyalRajasthan from "@/assets/style-previews/earrings/earrings__royal_rajasthan.webp";
import earringsBridalHeritage from "@/assets/style-previews/earrings/earrings__bridal_heritage.webp";
import earringsCinematicLuxury from "@/assets/style-previews/earrings/earrings__cinematic_luxury.webp";
import earringsQuietLuxury from "@/assets/style-previews/earrings/earrings__quiet_luxury.webp";
import earringsSignatureStudio from "@/assets/style-previews/earrings/earrings__signature_studio.webp";
import ringModernElegant from "@/assets/style-previews/ring/ring__modern_elegant.webp";
import ringRoyalRajasthan from "@/assets/style-previews/ring/ring__royal_rajasthan.webp";
import ringBridalHeritage from "@/assets/style-previews/ring/ring__bridal_heritage.webp";
import ringCinematicLuxury from "@/assets/style-previews/ring/ring__cinematic_luxury.webp";
import ringQuietLuxury from "@/assets/style-previews/ring/ring__quiet_luxury.webp";
import ringSignatureStudio from "@/assets/style-previews/ring/ring__signature_studio.webp";
import banglesModernElegant from "@/assets/style-previews/bangles/bangles__modern_elegant.webp";
import banglesRoyalRajasthan from "@/assets/style-previews/bangles/bangles__royal_rajasthan.webp";
import banglesBridalHeritage from "@/assets/style-previews/bangles/bangles__bridal_heritage.webp";
import banglesCinematicLuxury from "@/assets/style-previews/bangles/bangles__cinematic_luxury.webp";
import banglesQuietLuxury from "@/assets/style-previews/bangles/bangles__quiet_luxury.webp";
import banglesSignatureStudio from "@/assets/style-previews/bangles/bangles__signature_studio.webp";
import braceletModernElegant from "@/assets/style-previews/bracelet/bracelet__modern_elegant.webp";
import braceletRoyalRajasthan from "@/assets/style-previews/bracelet/bracelet__royal_rajasthan.webp";
import braceletBridalHeritage from "@/assets/style-previews/bracelet/bracelet__bridal_heritage.webp";
import braceletCinematicLuxury from "@/assets/style-previews/bracelet/bracelet__cinematic_luxury.webp";
import braceletQuietLuxury from "@/assets/style-previews/bracelet/bracelet__quiet_luxury.webp";
import braceletSignatureStudio from "@/assets/style-previews/bracelet/bracelet__signature_studio.webp";
import pendantModernElegant from "@/assets/style-previews/pendant/pendant__modern_elegant.webp";
import pendantRoyalRajasthan from "@/assets/style-previews/pendant/pendant__royal_rajasthan.webp";
import pendantBridalHeritage from "@/assets/style-previews/pendant/pendant__bridal_heritage.webp";
import pendantCinematicLuxury from "@/assets/style-previews/pendant/pendant__cinematic_luxury.webp";
import pendantQuietLuxury from "@/assets/style-previews/pendant/pendant__quiet_luxury.webp";
import pendantSignatureStudio from "@/assets/style-previews/pendant/pendant__signature_studio.webp";
import setModernElegant from "@/assets/style-previews/set/set__modern_elegant.webp";
import setRoyalRajasthan from "@/assets/style-previews/set/set__royal_rajasthan.webp";
import setBridalHeritage from "@/assets/style-previews/set/set__bridal_heritage.webp";
import setCinematicLuxury from "@/assets/style-previews/set/set__cinematic_luxury.webp";
import setQuietLuxury from "@/assets/style-previews/set/set__quiet_luxury.webp";
import setSignatureStudio from "@/assets/style-previews/set/set__signature_studio.webp";
import maangTikkaModernElegant from "@/assets/style-previews/maang_tikka/maang_tikka__modern_elegant.webp";
import maangTikkaRoyalRajasthan from "@/assets/style-previews/maang_tikka/maang_tikka__royal_rajasthan.webp";
import maangTikkaBridalHeritage from "@/assets/style-previews/maang_tikka/maang_tikka__bridal_heritage.webp";
import maangTikkaCinematicLuxury from "@/assets/style-previews/maang_tikka/maang_tikka__cinematic_luxury.webp";
import maangTikkaQuietLuxury from "@/assets/style-previews/maang_tikka/maang_tikka__quiet_luxury.webp";
import maangTikkaSignatureStudio from "@/assets/style-previews/maang_tikka/maang_tikka__signature_studio.webp";
import noseRingModernElegant from "@/assets/style-previews/nose_ring/nose_ring__modern_elegant.webp";
import noseRingRoyalRajasthan from "@/assets/style-previews/nose_ring/nose_ring__royal_rajasthan.webp";
import noseRingBridalHeritage from "@/assets/style-previews/nose_ring/nose_ring__bridal_heritage.webp";
import noseRingCinematicLuxury from "@/assets/style-previews/nose_ring/nose_ring__cinematic_luxury.webp";
import noseRingQuietLuxury from "@/assets/style-previews/nose_ring/nose_ring__quiet_luxury.webp";
import noseRingSignatureStudio from "@/assets/style-previews/nose_ring/nose_ring__signature_studio.webp";
import ankletModernElegant from "@/assets/style-previews/anklet/anklet__modern_elegant.webp";
import ankletRoyalRajasthan from "@/assets/style-previews/anklet/anklet__royal_rajasthan.webp";
import ankletBridalHeritage from "@/assets/style-previews/anklet/anklet__bridal_heritage.webp";
import ankletCinematicLuxury from "@/assets/style-previews/anklet/anklet__cinematic_luxury.webp";
import ankletQuietLuxury from "@/assets/style-previews/anklet/anklet__quiet_luxury.webp";
import ankletSignatureStudio from "@/assets/style-previews/anklet/anklet__signature_studio.webp";
import mangalsutraModernElegant from "@/assets/style-previews/mangalsutra/mangalsutra__modern_elegant.webp";
import mangalsutraRoyalRajasthan from "@/assets/style-previews/mangalsutra/mangalsutra__royal_rajasthan.webp";
import mangalsutraBridalHeritage from "@/assets/style-previews/mangalsutra/mangalsutra__bridal_heritage.webp";
import mangalsutraCinematicLuxury from "@/assets/style-previews/mangalsutra/mangalsutra__cinematic_luxury.webp";
import mangalsutraQuietLuxury from "@/assets/style-previews/mangalsutra/mangalsutra__quiet_luxury.webp";
import mangalsutraSignatureStudio from "@/assets/style-previews/mangalsutra/mangalsutra__signature_studio.webp";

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
