// ============================================================================
// FESTIVAL DATA — extracted verbatim from the "Real Estate Marathon & Mega
// Festival" concept HTML. This file is the single source of truth for all
// festival content. Components must NOT hardcode any text, tier or price.
//
// Only changes vs the concept file:
//   - Tailwind class strings (badgeColor, heroGradient, cardStyle, accent,
//     badgeClass) are replaced by semantic keys (theme / variant / tone) that
//     map to CSS tokens in src/styles/styles.css.
//   - Event hero images use the Unsplash sources from the concept HTML.
//   - FESTIVAL_STALL_TIERS and PILLAR_PACKAGES were inline <option> values in
//     the concept; they are structured here with ids (server never trusts raw prices).
//
// CONFIRM WITH BUSINESS BEFORE LAUNCH (concept vs existing site):
//   1. Race categories: marathon event lists 5K/10K/21.1K/42.2K with fees
//      (Rs 699-1,499) but the concept's own forms/Zumba text say 3K/5K/10K/21K.
//      The live registration (src/lib/pricing.js) must NOT be changed by this data.
//   2. Route length: concept 42.195K / 844 pillars vs existing /route page 21.097 km.
//   3. "Grand Island Pavilion" Rs 75,000 exists in concept forms but not in
//      the vendor cards text (only Rs 25,000 / 40,000 are described there).
//   4. Full-route pillars fixed at Rs 65,00,000 vs per-km rates (1.5L-2.5L / km).
//   5. Event slugs: marathon, zumba, expo, flea, grub, folktronica.
// ============================================================================

export const FESTIVAL_EVENTS = [
  {
    "id": "marathon",
    "slug": "marathon",
    "number": "01",
    "title": "REAL ESTATE MARATHON",
    "subtitle": "ASIA'S FIRST REALTY & CORPORATE ENDURANCE RUN",
    "tagline": "#RUN4REALESTATE — Where Developers, Architects, Bankers & Athletes Conquer the Track",
    "timing": "5:30 AM – 8:30 AM",
    "zone": "People’s Plaza / Necklace Road via Cable Bridge to Gachibowli Stadium",
    "theme": "orange",
    "heroImage": "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=1400&q=80",
    "stats": [
      {
        "label": "Race Categories",
        "value": "5K • 10K • 21.1K • 42.2K"
      },
      {
        "label": "Route Branding Inventory",
        "value": "844 Twin Pillars (100m)"
      },
      {
        "label": "Expected Runners",
        "value": "6,500+ Athletes"
      },
      {
        "label": "Prize & Trophy Pool",
        "value": "₹10 Lakhs+"
      }
    ],
    "overview": "The flagship dawn spectacle of the Mega Festival! Real Estate Marathon 2026 unites Hyderabad’s real estate developers, CREDAI/NAREDCO leaders, prop-tech founders, and athletes across an iconic Hyderabad route culminating inside Gachibowli Stadium—flanked by 2 sponsor branding pillars every 100 meters on both sides of the entire course.",
    "roles": {
      "participants": {
        "headline": "Run for Glory, Fitness & The Builder’s Cup Trophy",
        "subtext": "Choose your distance—from 5K Corporate Cup to the full 42.195K Hyderabad Realty Marathon.",
        "cards": [
          {
            "title": "42.195K Full Realty Marathon (Timed)",
            "detail": "Flag-off 5:00 AM • Full Hyderabad Route with 844 Twin Sponsor Pillars, RFID Chip, Pro Singlet, Medal & Recovery Brunch. Fee: ₹1,499"
          },
          {
            "title": "21.1K Half Marathon (Timed)",
            "detail": "Flag-off 5:30 AM • Cable Bridge & Gachibowli Loop • RFID Timing Chip, Official Dri-Fit Jersey & Finisher Medal. Fee: ₹1,199"
          },
          {
            "title": "10K Realty Challenge (Timed)",
            "detail": "Flag-off 6:00 AM • RFID Chip, Official Tee, Finisher Medal & Cash Prizes for Top 3 Male/Female. Fee: ₹899"
          },
          {
            "title": "5K Corporate Developer Cup",
            "detail": "Flag-off 6:30 AM • Compete in Teams of 5 for the prestigious Hyderabad Real Estate Rolling Trophy. Fee: ₹699/runner"
          }
        ],
        "ctaLabel": "Register as Marathon Runner"
      },
      "visitors": {
        "headline": "Cheer Along the Route & Inside Gachibowli Stadium Stands",
        "subtext": "Spectators, families, and corporate cheer squads get complimentary stadium gallery access.",
        "cards": [
          {
            "title": "Free Stadium Gallery Entry",
            "detail": "Watch the dramatic stadium track sprint finish from Gachibowli’s cantilevered spectator stands."
          },
          {
            "title": "Live LED Race Tracker & DJ",
            "detail": "Follow leaderboard splits live on stadium screens with live commentary and percussion cheer squads."
          },
          {
            "title": "Seamless Transition to Zumba & Prop Expo",
            "detail": "Immediately after the 8:00 AM medal ceremony, step onto the infield for Zumba & the Prop Expo."
          }
        ],
        "ctaLabel": "Book Free Spectator Pass"
      },
      "vendors": {
        "headline": "Sports, Nutrition & Recovery Stalls at Stadium Finish Plaza (₹25,000+/Day)",
        "subtext": "Open Non-Exclusive Policy: Multiple sports brands, clinics, beverage companies & realtors can set up stalls side-by-side.",
        "cards": [
          {
            "title": "Recovery & Physiotherapy Pods",
            "detail": "Set up ice-bath, sports massage, orthopedic checkup & physiotherapy booths at the finish line."
          },
          {
            "title": "Sports Apparel, Shoes & Wearables",
            "detail": "Showcase running gear, smartwatches, eyewear & hydration supplements to 6,500+ active buyers."
          },
          {
            "title": "Non-Exclusive Multi-Vendor Freedom",
            "detail": "Starting at ₹25,000/day. Multiple nutrition, diagnostic & fitness kiosks welcome with zero category lockouts."
          }
        ],
        "ctaLabel": "Apply for Marathon Zone Stall"
      },
      "sponsors": {
        "headline": "Own the Route: 2 Branding Pillars Every 100 Meters on Either Side (844 Pillars Total)",
        "subtext": "Unmatched repetitive visual recall—runners and broadcast cameras pass a pair of your branded Left & Right pillars every 100 meters!",
        "cards": [
          {
            "title": "20 Pillars Per Kilometer (1 Left + 1 Right Every 100m)",
            "detail": "Every 100-meter mark features dual-side 8ft x 3ft high-visibility sponsor pillars framing both sides of the running corridor."
          },
          {
            "title": "844 Branded Pillars Across Full 42.195K Route",
            "detail": "Book 1 KM Pillar Blocks (20 Pillars), 5 KM Corridor Blocks (100 Pillars), or Full-Route Domination alongside Title/Powered-By tiers."
          },
          {
            "title": "Title (₹2.50 Cr) & Powered By (₹1.25 Cr) Bib + Arch Dominance",
            "detail": "Combine route pillars with official runner bibs, finisher medal ribbons & Gachibowli Stadium Finish Arch naming."
          }
        ],
        "ctaLabel": "Book Route Pillars / Sponsorship"
      }
    }
  },
  {
    "id": "zumba",
    "slug": "zumba",
    "number": "02",
    "title": "ZUMBA DANCE FESTIVAL",
    "subtitle": "HYDERABAD'S BIGGEST STADIUM DANCE FITNESS FIESTA",
    "tagline": "3 Hours of Non-Stop Bollywood, Tollywood, Afro & Latin Beats on the Stadium Infield",
    "timing": "8:00 AM – 10:30 AM",
    "zone": "Central Stadium Concert Stage & Turf Arena",
    "theme": "pink",
    "heroImage": "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=1400&q=80",
    "stats": [
      {
        "label": "Master Trainers",
        "value": "15+ ZIN Stars"
      },
      {
        "label": "Dance Floor",
        "value": "3,000+ Dancers"
      },
      {
        "label": "Sound & FX",
        "value": "Concert Line-Array"
      },
      {
        "label": "Vibe",
        "value": "Dhol + Latin Bass"
      }
    ],
    "overview": "Right as the marathon finishers cross the arch, Gachibowli Stadium transforms into an explosive open-air dance arena! Led by celebrity ZIN Master Trainers and live dhol percussionists, the Zumba Dance Festival blends high-calorie cardio with pure carnival euphoria.",
    "roles": {
      "participants": {
        "headline": "Dance, Sweat & Shine Under the Morning Spotlight",
        "subtext": "No dance experience needed—just bring your energy! Free entry for all registered Marathon runners.",
        "cards": [
          {
            "title": "Solo & Buddy Dance Pass (₹399)",
            "detail": "Full 2.5-hour infield dance floor access, neon sweatband, electrolyte drink & digital fitness badge."
          },
          {
            "title": "Complimentary for Marathon Runners",
            "detail": "Every 3K, 5K, 10K & 21K runner gets automatic VIP turf access with their race bib."
          },
          {
            "title": "Best Energy & Group Squad Awards",
            "detail": "Spot prizes for Most Energetic Dancer, Best Corporate Dance Crew & Best Neon Fitness Outfit."
          }
        ],
        "ctaLabel": "Book Zumba Dance Pass"
      },
      "visitors": {
        "headline": "Feel the Stadium Rhythm & Join Flash-Mob Waves",
        "subtext": "Bring your friends and family to watch synchronized stadium choreography or jump in anytime.",
        "cards": [
          {
            "title": "Interactive Crowd Choreography",
            "detail": "Easy-to-follow Tollywood & Bollywood hook-steps designed so everyone in the stands can dance along."
          },
          {
            "title": "Healthy Smoothie & Detox Bar Access",
            "detail": "Steps away from cold-pressed juices, protein bowls and gourmet breakfast counters."
          }
        ],
        "ctaLabel": "Claim Visitor Entry Pass"
      },
      "vendors": {
        "headline": "Athleisure, Beauty, Wellness & Beverage Pop-Ups (₹25,000+/Day)",
        "subtext": "Connect directly with 3,000+ health-conscious youth, women & corporate professionals under our Non-Exclusive Multi-Vendor Policy.",
        "cards": [
          {
            "title": "Activewear, Gym & Yoga Studios",
            "detail": "Sell athleisure, offer trial memberships, body-composition scans & studio vouchers."
          },
          {
            "title": "Health Drinks, Smoothies & Skincare",
            "detail": "High-velocity sales for hydration drinks, sunscreens, protein bars & organic beauty brands."
          },
          {
            "title": "Multiple Vendors Welcome (₹25K+/Day)",
            "detail": "No exclusivity lockouts—multiple fitness clubs, nutritionists & lifestyle brands can exhibit simultaneously."
          }
        ],
        "ctaLabel": "Reserve Zumba Arena Stall"
      },
      "sponsors": {
        "headline": "High-Energy Stage & Youth Lifestyle Brand Integration",
        "subtext": "Unmatched viral reels, drone dance shots, and high-tempo brand recall.",
        "cards": [
          {
            "title": "Title & Powered By Stage Dominance",
            "detail": "Mainstage LED screen wrap, branded sweatbands & trainer apparel for Title (₹2.50 Cr) & Powered By (₹1.25 Cr) sponsors."
          },
          {
            "title": "Co-Sponsor Hydration & Cool-Down Mist Zone",
            "detail": "Co-Sponsors (₹60L) & Associates (₹25L) own the branded mist tunnels, selfie booths & stage shoutouts."
          }
        ],
        "ctaLabel": "Explore Zumba Sponsorship"
      }
    }
  },
  {
    "id": "expo",
    "slug": "expo",
    "number": "03",
    "title": "INTERNATIONAL PROP EXPO",
    "subtitle": "ASIA'S PREMIER REAL ESTATE, PROPTECH & INVESTMENT SUMMIT",
    "tagline": "Elite Bare-Space Pavilions (500 Sq.Ft. to 100 Sq.Yds.) • ₹1,00,000 to ₹25,00,000 Per Stall Display",
    "timing": "10:00 AM – 7:00 PM",
    "zone": "Air-Conditioned International Pavilion Halls",
    "theme": "gold",
    "heroImage": "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1400&q=80",
    "stats": [
      {
        "label": "Elite Stall Range",
        "value": "₹1L – ₹25L / Stall"
      },
      {
        "label": "Bare-Space Footprint",
        "value": "500 Sq.Ft – 100 Sq.Yds"
      },
      {
        "label": "HNI & Buyer Footfall",
        "value": "15,000+ Visitors"
      },
      {
        "label": "Visitor Entry",
        "value": "100% FREE"
      }
    ],
    "overview": "The commercial crown jewel of the festival! International Prop Expo offers bespoke bare-space exhibition footprints from 500 Sq.Ft. up to 100 Square Yards (900 Sq.Ft.), priced from ₹1,00,000 to ₹25,00,000 based on strategic hall placement—enabling builders to construct architectural scale-model villas, VR sky-lounges, and luxury developer pavilions.",
    "roles": {
      "participants": {
        "headline": "For Developers, Realtors, PropTechs & Panel Speakers",
        "subtext": "Showcase RERA-approved projects, launch new towers, and close high-intent spot bookings.",
        "cards": [
          {
            "title": "6 Curated Property Zones",
            "detail": "Residential Skyscrapers, Luxury Villas, HMDA/DTCP Open Plots, Commercial REITs, PropTech & Green Building."
          },
          {
            "title": "Real Estate Leadership Conclave",
            "detail": "Keynote panels on Hyderabad 2030 Infrastructure, NRI Capital Inflows & AI in Real Estate."
          },
          {
            "title": "RealEstateJobs.co.in Talent Lounge",
            "detail": "Dedicated CXO networking & real estate recruitment showcase."
          }
        ],
        "ctaLabel": "Register as Exhibitor / Delegate"
      },
      "visitors": {
        "headline": "Compare 100+ Projects & Unlock Expo-Only Spot Offers (FREE ENTRY)",
        "subtext": "Zero entry fee for homebuyers, investors, NRIs, and families.",
        "cards": [
          {
            "title": "Spot Booking Discounts & Zero Floor-Rise",
            "detail": "Exclusive expo-day price locks, gold coin offers & waived registration charges from top builders."
          },
          {
            "title": "Instant Bank Home Loan Sanction Desk",
            "detail": "Compare interest rates from SBI, HDFC, ICICI & Kotak on the spot with instant eligibility letters."
          },
          {
            "title": "Hourly Gold & Smart Home Lucky Draws",
            "detail": "Every registered visitor enters hourly draws for smart home kits & luxury staycations."
          }
        ],
        "ctaLabel": "Get Free VIP Visitor Pass"
      },
      "vendors": {
        "headline": "Elite Placement-Based Exhibition Stalls: ₹1,00,000 to ₹25,00,000 (500 Sq.Ft. to 100 Sq.Yds.)",
        "subtext": "Generous bare-space footprints (500 sq.ft. up to 100 sq.yds. / 900 sq.ft.) engineered to build custom luxury stalls, villa facades & 3D scale models.",
        "cards": [
          {
            "title": "Main Atrium Anchor Pavilion — ₹25,00,000 (100 Sq. Yds. / 900 Sq. Ft.)",
            "detail": "4-side open centerpiece island at the Main VIP Entry & Conclave Stage Axis with VVIP client lounge."
          },
          {
            "title": "Central Boulevard Corner — ₹15,00,000 (80 Sq. Yds. / 720 Sq. Ft.)",
            "detail": "3-side open prime corner on the Main Investor Concourse for large township scale models."
          },
          {
            "title": "Luxury & NRI Promenade — ₹8,00,000 (70 Sq. Yds.) | Prime Avenue — ₹4,00,000 (60 Sq. Yds.)",
            "detail": "2-side open high-footfall pavilions facing the VIP Buyer & Banking Lounge."
          },
          {
            "title": "Standard Elite Developer Stall — ₹1,00,000 (500 Sq. Ft.)",
            "detail": "500 sq.ft. inline custom-build display space ideal for boutique developers, open plots & PropTech showcases."
          }
        ],
        "ctaLabel": "Configure & Book Elite Prop Expo Stall"
      },
      "sponsors": {
        "headline": "Command High-Net-Worth Buyer & Industry Decision-Maker Mindshare",
        "subtext": "Combine Title/Powered-By sponsorships (₹2.50 Cr – ₹5 Lakhs) with flagship 100 Sq.Yd. Atrium Pavilions.",
        "cards": [
          {
            "title": "Title Sponsor (₹2.50 Cr) — End-to-End Event Costing",
            "detail": "Grand Entrance Arch, complimentary 100 Sq.Yd. (900 sq.ft.) Atrium Pavilion, Conclave Naming & Full Lead Analytics."
          },
          {
            "title": "Powered By (₹1.25 Cr) — PR & Marketing Ownership",
            "detail": "Co-branded across all real estate print ads, airport/metro media, press meets & 80 Sq.Yd. corner pavilion."
          },
          {
            "title": "Co-Sponsor (₹60L) | Associate (₹25L) | Supporting (₹5L)",
            "detail": "Flexible high-ROI packages with exhibition pavilions, panel slots & VIP buyer lounge access."
          }
        ],
        "ctaLabel": "Request Expo Sponsorship Deck"
      }
    }
  },
  {
    "id": "flea",
    "slug": "flea",
    "number": "04",
    "title": "TELANGANA FLEA MARKET",
    "subtitle": "HANDLOOMS, INDIE FASHION, ARTISANAL CRAFT & LIFESTYLE SOUK",
    "tagline": "Celebrating Telangana’s Rich Heritage Alongside Hyderabad’s Trendiest Indie Creators",
    "timing": "11:00 AM – 9:30 PM",
    "zone": "Heritage Courtyard & Stadium Promenade",
    "theme": "amber",
    "heroImage": "https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?auto=format&fit=crop&w=1400&q=80",
    "stats": [
      {
        "label": "Curated Pop-Ups",
        "value": "60+ Boutiques"
      },
      {
        "label": "Craft Heritage",
        "value": "Pochampally & Bidri"
      },
      {
        "label": "Live Workshops",
        "value": "Pottery & Cheriyal"
      },
      {
        "label": "Vibe",
        "value": "Boho + Royal Deccan"
      }
    ],
    "overview": "A vibrant open-air cultural bazaar brimming with color, craftsmanship, and indie entrepreneurship. From GI-tagged Pochampally Ikat weaves, Narayanpet sarees, and Nirmal paintings to contemporary boho fashion, handmade silver jewelry, and eco-friendly home decor.",
    "roles": {
      "participants": {
        "headline": "For Artisans, Indie Designers, Thrift Labels & Workshop Hosts",
        "subtext": "Showcase your creations to 15,000+ affluent Hyderabad shoppers, families, and festival-goers.",
        "cards": [
          {
            "title": "Heritage Handloom & GI Craft Cluster",
            "detail": "Dedicated showcase for Pochampally, Gadwal, Siddipet Gollabama, Bidriware & Pembarthi brass."
          },
          {
            "title": "Indie Fashion, Jewelry & Home Decor",
            "detail": "Curated lifestyle pop-ups for sustainable clothing, terracotta planters, candles & art prints."
          },
          {
            "title": "Live Craft & Pottery Workshops",
            "detail": "Host paid/interactive block-printing, pottery wheel & Cheriyal scroll painting sessions."
          }
        ],
        "ctaLabel": "Apply as Flea Creator / Artisan"
      },
      "visitors": {
        "headline": "Shop Authentic, Discover Indie Brands & Unwind with Street Buskers",
        "subtext": "Stroll through fairy-lit canopies with live acoustic musicians, caricaturists, and kids’ play zones.",
        "cards": [
          {
            "title": "Direct-from-Weaver & Designer Pricing",
            "detail": "Shop authentic handlooms and boutique labels without middleman markups."
          },
          {
            "title": "Kids Creative Carnival & Busker Corner",
            "detail": "Face painting, magic shows, caricature artists & acoustic indie performances all afternoon."
          }
        ],
        "ctaLabel": "Register for Free Flea Entry"
      },
      "vendors": {
        "headline": "Boutique Canopy & Pagoda Stalls from ₹25,000 / Day (Non-Exclusive)",
        "subtext": "Multiple fashion, jewelry, decor, and lifestyle vendors are welcome to apply—zero brand exclusivity restrictions.",
        "cards": [
          {
            "title": "Designer Canopy Stall (₹25,000 / Day)",
            "detail": "Weather-proof white pagoda tent, display racks/table, warm LED lighting & power connection."
          },
          {
            "title": "Corner Boutique Pod (₹40,000 / Day)",
            "detail": "High-visibility walkway junction stall with extra mannequin & rack space."
          },
          {
            "title": "Open Multi-Vendor Policy",
            "detail": "Multiple apparel, jewelry, footwear & gift vendors can participate simultaneously."
          }
        ],
        "ctaLabel": "Book Flea Market Stall"
      },
      "sponsors": {
        "headline": "Warm, Instagrammable Cultural & Lifestyle Brand Touchpoints",
        "subtext": "Associate your brand with Telangana heritage, women entrepreneurship, and conscious shopping.",
        "cards": [
          {
            "title": "Flea Market Entrance Arch & Tote Bag Branding",
            "detail": "Title (₹2.50 Cr), Powered By (₹1.25 Cr) & Co-Sponsors (₹60L) featured on 5,000+ reusable shopping totes."
          },
          {
            "title": "Artisan Workshop & Selfie Installation Naming",
            "detail": "Associate (₹25L) & Supporting Partners (₹5L) can brand live craft zones and boho lounge seating."
          }
        ],
        "ctaLabel": "Partner with Telangana Flea"
      }
    }
  },
  {
    "id": "grub",
    "slug": "grub",
    "number": "05",
    "title": "REGIONAL GRUB FEST",
    "subtitle": "THE GRAND CULINARY TRAIL OF TELANGANA & DECCAN",
    "tagline": "From Authentic Telangana Natukodi & Sarvapindi to Royal Hyderabadi Dum Biryani & Craft Mocktails",
    "timing": "10:00 AM – 10:30 PM",
    "zone": "Deccani Culinary Plaza & Shaded Picnic Lawns",
    "theme": "red",
    "heroImage": "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=1400&q=80",
    "stats": [
      {
        "label": "Culinary Counters",
        "value": "50+ Food Stalls"
      },
      {
        "label": "Cuisines",
        "value": "Telangana • Deccan • Global"
      },
      {
        "label": "Dining Seating",
        "value": "1,500+ Lawn Seats"
      },
      {
        "label": "Hygiene Standard",
        "value": "FSSAI Certified"
      }
    ],
    "overview": "A sensory feast celebrating the bold, fiery, and royal flavors of Telangana and Hyderabad! Whether you’re refueling after a 10K run or feasting during the evening Folktronica concert, Regional Grub Fest brings iconic cloud kitchens, heritage sweet houses, millet innovators, and gourmet food trucks into one aroma-filled plaza.",
    "roles": {
      "participants": {
        "headline": "For Foodies, Chefs, Culinary Influencers & Families",
        "subtext": "Taste regional classics, vote in the Hyderabad Biryani & Millet Cook-Off, and enjoy all-day dining.",
        "cards": [
          {
            "title": "Telangana Heritage Kitchens",
            "detail": "Authentic Sarvapindi, Sakinalu, Jonna Rotte, Golichina Mamsam, Bagara Rice & Bellam Garelu."
          },
          {
            "title": "Royal Hyderabadi & Deccani Trail",
            "detail": "Wood-fired Dum Biryani, Patthar ka Gosht, Lukhmi, Irani Chai, Osmania Biscuits & Double Ka Meetha."
          },
          {
            "title": "Healthy Post-Run & Millet Zone",
            "detail": "Cold-pressed juices, smoothie bowls, ragi dosas, artisanal gelatos & zero-proof craft mocktails."
          }
        ],
        "ctaLabel": "Get Grub Fest Entry Pass"
      },
      "visitors": {
        "headline": "All-Day Family Dining Right Next to the Concert & Expo Arenas",
        "subtext": "Convenient digital/cash counters, shaded cabanas, and dedicated kids’ treat corners.",
        "cards": [
          {
            "title": "Shaded Picnic Lawns & Acoustic Stage",
            "detail": "Relax under canopy lounges with live acoustic music while enjoying regional delicacies."
          },
          {
            "title": "Hygienic Roaming & Wash Stations",
            "detail": "Dedicated handwash stations, FSSAI-verified kitchens, and separate Veg/Non-Veg zones."
          }
        ],
        "ctaLabel": "Claim Visitor Pass"
      },
      "vendors": {
        "headline": "Food Courts, Trucks & Beverage Counters from ₹25,000 / Day (Non-Exclusive)",
        "subtext": "Open Multi-Vendor Policy: Multiple biryani brands, chaat counters, dessert parlors & beverage stalls welcome—no exclusivity!",
        "cards": [
          {
            "title": "Standard Food Stall (₹25,000 / Day)",
            "detail": "10ft x 10ft covered kitchen booth, serving counter, FSSAI waste bins & 15A power supply."
          },
          {
            "title": "Corner Food Truck / Live Grill Bay (₹40,000 / Day)",
            "detail": "High-footfall corner bay with extra prep space and high-load power hookup."
          },
          {
            "title": "Zero Exclusivity — High Volume Footfall",
            "detail": "15,000+ hungry runners, shoppers & concert-goers from 6 AM to 10:30 PM. Multiple brands per category allowed."
          }
        ],
        "ctaLabel": "Book Food / Beverage Stall"
      },
      "sponsors": {
        "headline": "Own the High-Dwell Dining & Beverage Experience",
        "subtext": "Everyone visits the Grub Fest—put your brand on every dining table, cup, and food plaza arch.",
        "cards": [
          {
            "title": "Grub Plaza Naming & Dining Table Branding",
            "detail": "Co-Sponsors (₹60L) & Associate Sponsors (₹25L) own the Main Dining Pavilion & Hydration Lounges."
          },
          {
            "title": "FMCG, Beverage & Kitchen Appliance Activation",
            "detail": "Supporting Partners (₹5L+) can run live cooking demos, sampling kiosks & recipe contests."
          }
        ],
        "ctaLabel": "Sponsor Regional Grub Fest"
      }
    }
  },
  {
    "id": "folktronica",
    "slug": "folktronica",
    "number": "06",
    "title": "FOLKTRONICA MUSIC CARNIVAL",
    "subtitle": "TELANGANA FOLK SOUL MEETS HIGH-VOLTAGE ELECTRONIC MUSIC",
    "tagline": "The Grand Sunset-to-Night Stadium Spectacle • Live Dappu, Oggukatha, Synth Bass & Laser Pyro",
    "timing": "6:30 PM – 11:00 PM",
    "zone": "Gachibowli Stadium Grand Concert Arena",
    "theme": "sunset",
    "heroImage": "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1400&q=80",
    "stats": [
      {
        "label": "Genre Fusion",
        "value": "Telangana Folk + EDM"
      },
      {
        "label": "Concert Crowd",
        "value": "12,000+ Fans"
      },
      {
        "label": "Production",
        "value": "360° Laser & Pyro"
      },
      {
        "label": "Showtime",
        "value": "6:30 PM – 11:00 PM"
      }
    ],
    "overview": "The electrifying crowning jewel of the Real Estate Marathon & Mega Festival! FOLKTRONICA is a sensory explosion where raw, earthy Telangana folk rhythms—thundering Dappu ensembles, Oggukatha storytellers, and folk vocalists—collide live on stage with progressive house DJs, synth-bass drops, and stadium-scale laser choreography.",
    "roles": {
      "participants": {
        "headline": "Experience Hyderabad’s Most Iconic Fusion Concert Night",
        "subtext": "Choose from General Carnival Arena, Golden Fan Pit, or Luxury VIP Skydeck tables.",
        "cards": [
          {
            "title": "Carnival General Arena Pass (₹799)",
            "detail": "Full stadium concert access, LED glow wristband & access to concert food/beverage courts."
          },
          {
            "title": "Golden Front-Stage Fan Pit (₹1,999)",
            "detail": "Right up against the mainstage thrust, priority entry lane & complimentary welcome mocktail."
          },
          {
            "title": "VIP Skydeck Corporate Table (₹24,999 / 6 Guests)",
            "detail": "Elevated luxury lounge deck, dedicated butler service, gourmet platter & VIP parking."
          }
        ],
        "ctaLabel": "Book FOLKTRONICA Concert Tickets"
      },
      "visitors": {
        "headline": "From Sunset Folk Jams to the 10:30 PM Pyrotechnic Finale",
        "subtext": "An unforgettable night out for music lovers, corporate teams, NRIs, and families.",
        "cards": [
          {
            "title": "4.5 Hours of Non-Stop Live Sets",
            "detail": "Opening Folk Percussion Showcase (6:30 PM) → Indie Fusion Band (7:45 PM) → Headliner FOLKTRONICA DJ + Live Folk Set (9:00 PM)."
          },
          {
            "title": "Glow Art, Neon Photo Tunnels & Night Grub",
            "detail": "UV face-painting booths, 360° slow-mo video rigs & late-night street food counters."
          }
        ],
        "ctaLabel": "Reserve Concert Passes"
      },
      "vendors": {
        "headline": "Concert Night F&B, Glow Merch & Experiential Stalls (₹25,000+/Day)",
        "subtext": "Capitalize on peak evening concert energy with our Non-Exclusive Multi-Vendor Policy.",
        "cards": [
          {
            "title": "Concert Beverage, Mocktail & Quick-Bite Stalls",
            "detail": "Starting at ₹25,000/day. High-margin impulse sales during peak 6:30 PM – 11:00 PM concert hours."
          },
          {
            "title": "LED Glow Merch, Festival Fashion & Art Stalls",
            "detail": "Sell neon accessories, custom tees, temporary tattoos & festival collectibles."
          },
          {
            "title": "Multiple Vendors Welcome — Zero Exclusivity",
            "detail": "Multiple food, beverage & merchandise brands can operate simultaneously across the stadium concourse."
          }
        ],
        "ctaLabel": "Apply for Concert Arena Stall"
      },
      "sponsors": {
        "headline": "Headline Concert Naming, Mainstage LEDs & VIP Skydeck Hospitality",
        "subtext": "Put your brand at the emotional peak of the entire festival in front of 12,000+ cheering fans.",
        "cards": [
          {
            "title": "Title Sponsor (₹2.50 Cr) — \"FOLKTRONICA Presented By [Brand]\"",
            "detail": "Mainstage center crown branding, custom laser logo projection, backstage artist meet-and-greet & VIP Skydeck."
          },
          {
            "title": "Powered By (₹1.25 Cr) — Concert Media & Influencer Ownership",
            "detail": "Co-branded across all concert promos, aftermovie, radio spots & LED side-wings."
          },
          {
            "title": "Co-Sponsor (₹60L) | Associate (₹25L) | Supporting (₹5L)",
            "detail": "Fan-pit wristbands, VIP Skydeck hospitality tables, on-stage AV spots & concert ticket branding."
          }
        ],
        "ctaLabel": "Sponsor FOLKTRONICA"
      }
    }
  }
];

export const SPONSORSHIP_TIERS = [
  {
    "id": "title",
    "badge": "TIER 01 • GRAND FLAGSHIP",
    "name": "Title Sponsor",
    "amount": "₹2.50 Crores",
    "costAllocation": "End-to-End Event Costing Ownership",
    "highlights": [
      "Exclusive Naming Rights: \"[Brand] Real Estate Marathon & Mega Festival 2026\"",
      "Covers End-to-End Event Costing across stadium production, staging & operations",
      "Complimentary 100 Sq. Yds. (900 Sq. Ft.) Main Atrium Anchor Pavilion in Prop Expo",
      "Full-route 100m Dual-Side Pillar priority, Finish Arch naming & VIP Skydeck hospitality"
    ],
    "variant": "flagship"
  },
  {
    "id": "powered",
    "badge": "TIER 02 • CO-PRESENTING",
    "name": "Powered By Sponsor",
    "amount": "₹1.25 Crores",
    "costAllocation": "PR & Marketing Cost Ownership",
    "highlights": [
      "Exclusive Billing: \"Powered By [Brand]\" across all ATL, BTL, PR & Digital campaigns",
      "Drives PR & Marketing Cost across press conferences, influencers, OOH & media buys",
      "Complimentary 80 Sq. Yds. (720 Sq. Ft.) Central Boulevard Corner Pavilion in Prop Expo",
      "Official Runner Bib co-branding, mainstage LED loops & keynote speaking slot"
    ],
    "variant": "featured"
  },
  {
    "id": "cosponsor",
    "badge": "TIER 03 • DUAL ARENA",
    "name": "Co-Sponsor",
    "amount": "₹60 Lakhs",
    "costAllocation": "Multi-Zone Naming & Brand Integration",
    "highlights": [
      "Co-Sponsor billing across two flagship festival arenas (e.g., Prop Expo & Folktronica)",
      "70 Sq. Yds. (630 Sq. Ft.) Luxury Promenade pavilion or dual high-traffic festival zones",
      "Route pillar block allocation, stage AV spots & VIP lounge passes",
      "Lead-generation access & brand integration in festival communications"
    ],
    "variant": "standard"
  },
  {
    "id": "associate",
    "badge": "TIER 04 • ZONE ACTIVATION",
    "name": "Associate Sponsor",
    "amount": "₹25 Lakhs",
    "costAllocation": "Dedicated Zone & Experiential Activation",
    "highlights": [
      "Dedicated experiential zone or hydration/lounge activation across the festival",
      "60 Sq. Yds. (540 Sq. Ft.) Prime Avenue stall or multi-day festival activation footprint",
      "Logo presence on event collaterals, directional signage & digital promotions",
      "VIP passes & corporate runner entries for your leadership team"
    ],
    "variant": "standard"
  },
  {
    "id": "supporting",
    "badge": "TIER 05 • PARTNER ACCESS",
    "name": "Supporting Partner",
    "amount": "₹5 Lakhs",
    "costAllocation": "Brand Visibility & Kiosk Presence",
    "highlights": [
      "Official Supporting Partner logo on Website, Partner Wall & Press Backdrop",
      "1 Standard Exhibition Kiosk / Stall + 4 VIP Networking Passes",
      "Corporate Relay Entry (5 Runners) in Real Estate Marathon",
      "Direct lead-capture access & post-event attendee directory"
    ],
    "variant": "standard"
  }
];

export const PROP_EXPO_TIERS = [
  {
    "id": "atrium-anchor",
    "tierLabel": "TIER 01 • CROWN ISLAND",
    "name": "Main Atrium Anchor Pavilion",
    "price": 2500000,
    "priceFormatted": "₹25,00,000",
    "areaSqYds": "100 Sq. Yds.",
    "areaSqFt": "900 Sq. Ft.",
    "openSides": "4-Side Open Island",
    "placement": "Main VIP Entry & Conclave Stage Axis",
    "specs": "Full bare-space for double-height villa facade, 3D township scale model, private VVIP lounge & 15 kVA power",
    "tone": "gold"
  },
  {
    "id": "central-boulevard",
    "tierLabel": "TIER 02 • TRIPLE-OPEN CORNER",
    "name": "Central Boulevard Corner Pavilion",
    "price": 1500000,
    "priceFormatted": "₹15,00,000",
    "areaSqYds": "80 Sq. Yds.",
    "areaSqFt": "720 Sq. Ft.",
    "openSides": "3-Side Open Corner",
    "placement": "Main Investor & HNI Concourse Intersection",
    "specs": "Custom designer pavilion space, architectural miniature display bay, AV LED wall & 10 kVA power",
    "tone": "orange"
  },
  {
    "id": "luxury-nri",
    "tierLabel": "TIER 03 • VIP LOUNGE AXIS",
    "name": "Luxury & NRI Lounge Promenade",
    "price": 800000,
    "priceFormatted": "₹8,00,000",
    "areaSqYds": "70 Sq. Yds.",
    "areaSqFt": "630 Sq. Ft.",
    "openSides": "2-Side Open Corner",
    "placement": "Directly Facing VIP Buyer & Banking Lounge",
    "specs": "Custom-build elite suite for luxury villas, gated communities & NRI investment advisory",
    "tone": "navy-gold"
  },
  {
    "id": "prime-avenue",
    "tierLabel": "TIER 04 • HIGH-FOOTFALL CORRIDOR",
    "name": "Prime Avenue Builder Stall",
    "price": 400000,
    "priceFormatted": "₹4,00,000",
    "areaSqYds": "60 Sq. Yds.",
    "areaSqFt": "540 Sq. Ft.",
    "openSides": "2-Side Open Corridor",
    "placement": "Primary Residential & Commercial Exhibition Avenue",
    "specs": "Custom architectural booth space with scale-model plinth, client discussion tables & 6 kVA power",
    "tone": "navy-light"
  },
  {
    "id": "standard-elite",
    "tierLabel": "TIER 05 • ELITE CUSTOM DISPLAY",
    "name": "Standard Elite Developer Stall",
    "price": 100000,
    "priceFormatted": "₹1,00,000",
    "areaSqYds": "~55.5 Sq. Yds.",
    "areaSqFt": "500 Sq. Ft.",
    "openSides": "Inline Custom-Build Space",
    "placement": "Curated Developer, PropTech & Open-Plot Gallery",
    "specs": "500 sq.ft. bare/customizable display bay to build bespoke brand wall, VR pod & sales counter",
    "tone": "slate"
  }
];

export const ROUTE_SEGMENTS = [
  {
    "id": "seg-a",
    "code": "SEGMENT A • KM 0 – KM 10",
    "title": "People’s Plaza, Necklace Road & Secretariat Heritage Loop",
    "distanceKm": 10,
    "pillarsCount": 200,
    "footfallNote": "Flag-Off Surge • Peak Crowd Density & Morning Press Cameras",
    "landmarks": "People’s Plaza Start Arch → Hussain Sagar Lakefront → TS Secretariat → Tank Bund Turnaround",
    "ratePerKmBlock": 150000,
    "highlight": "100m Dual-Side Twin Pillars flanking lakeside promenade; highest runner density before pack splits."
  },
  {
    "id": "seg-b",
    "code": "SEGMENT B • KM 10 – KM 21.1",
    "title": "Banjara Hills, KBR Park Perimeter & Jubilee Hills Ridge",
    "distanceKm": 11.1,
    "pillarsCount": 222,
    "footfallNote": "Affluent Residential Corridor • High-Visibility Elevation",
    "landmarks": "Panjagutta Flyover → Road No. 2 Banjara Hills → KBR National Park Gate → Jubilee Hills Checkpost",
    "ratePerKmBlock": 175000,
    "highlight": "Twin Left & Right branding pillars every 100m along Hyderabad’s premier HNI residential avenue."
  },
  {
    "id": "seg-c",
    "code": "SEGMENT C • KM 21.1 – KM 32",
    "title": "Durgam Cheruvu Cable Bridge & Mindspace IT Corridor",
    "distanceKm": 10.9,
    "pillarsCount": 218,
    "footfallNote": "Most Photographed Landmark • Drone & Reels Hotspot",
    "landmarks": "Cable Bridge Iconic Crossing → Inorbit / Mindspace Skyscrapers → IKEA Rotary → Biodiversity Junction",
    "ratePerKmBlock": 225000,
    "highlight": "Iconic photo-op corridor! Every runner selfie & drone shot captures your 100m twin roadside pillars."
  },
  {
    "id": "seg-d",
    "code": "SEGMENT D • KM 32 – KM 42.195",
    "title": "HITEX, Financial District & Gachibowli Stadium Finish Runway",
    "distanceKm": 10.195,
    "pillarsCount": 204,
    "footfallNote": "Sprint Finish Tunnel & 15,000+ Stadium Spectator Approach",
    "landmarks": "HITEX Arch → IIIT Junction → ISB / Financial District → GMC Balayogi Gachibowli Stadium Finish Arch",
    "ratePerKmBlock": 250000,
    "highlight": "Final 10KM victory stretch leading straight into Gachibowli Stadium & International Prop Expo."
  }
];

export const FESTIVAL_STALL_TIERS = [
  {
    "id": "standard",
    "name": "Standard Festival Stall",
    "price": 25000,
    "priceFormatted": "₹25,000",
    "unit": "Single Event Day",
    "description": "3m x 3m Octanorm / Pagoda booth with fascia, table, 2 chairs and power."
  },
  {
    "id": "prime-corner",
    "name": "Prime Corner Stall",
    "price": 40000,
    "priceFormatted": "₹40,000",
    "unit": "Single Event Day",
    "description": "Two-side-open, high-footfall intersection stall with extra branding."
  },
  {
    "id": "grand-island",
    "name": "Grand Island Pavilion",
    "price": 75000,
    "priceFormatted": "₹75,000",
    "unit": "Single Event Day",
    "description": "Four-side-open, single-day flagship pavilion for scale models and lounges."
  }
];

export const PILLAR_PACKAGES = [
  {
    "id": "km-1",
    "label": "1 KM Corridor Block — 20 Twin Pillars (100m L+R)",
    "km": 1,
    "pillars": 20
  },
  {
    "id": "km-5",
    "label": "5 KM Zone Domination — 100 Twin Pillars (100m L+R)",
    "km": 5,
    "pillars": 100
  },
  {
    "id": "km-10",
    "label": "10 KM Sector Exclusive — 200 Twin Pillars (100m L+R)",
    "km": 10,
    "pillars": 200
  },
  {
    "id": "km-full",
    "label": "Full 42.195K Route Domination — All 844 Twin Pillars",
    "km": 42.195,
    "pillars": 844,
    "fixedPrice": 6500000
  }
];

export const PILLARS_PER_KM = 20; // 2 every 100 m on each side
export const TOTAL_ROUTE_PILLARS = 844;

export const getEvent = (slug) => FESTIVAL_EVENTS.find((e) => e.slug === slug) || null;
