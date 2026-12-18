const evidence = {
 "ideas": {
  "babysitting": {
   "A1": "A teenager is watching one neighbor’s child for the first time. What hourly rate fits a beginner?",
   "A2": "Parents have three children. How much extra should the sitter charge beyond the one-child rate?",
   "A3": "The parents will be away overnight. How should the sitter charge for hours everyone sleeps?",
   "A4": "A family wants after-school care every weekday. What weekly price should the sitter quote?",
   "A5": "The sitter usually watches schoolchildren. Should caring for an infant cost more?",
   "B1": "I'm fourteen. What hourly rate should I suggest for my first evening watching two children next door?",
   "B2": "The parents booked until midnight but got back at two. What should I request for the overrun?",
   "B3": "Three families want me to watch their children together. What should each family pay?",
   "B4": "I'll stay two nights with a toddler. Should I bill sleeping hours at my usual rate?",
   "B5": "A family offered $200 weekly for school pickup and afternoons. Is it worth giving up my shifts?",
   "C1": "How much should I add per hour for a second child?",
   "C2": "Should I charge my usual rate after the kids fall asleep?",
   "C3": "What flat fee covers the sleeping hours of an overnight stay?",
   "C4": "Do I bill the extra half hour when the parents get home late?",
   "C5": "How do I raise my rate with a family I’ve babysat for years?"
  },
  "pet sitting": {
   "A1": "A neighbor wants two daily cat visits during vacation. What should each visit cost?",
   "A2": "The owner wants someone sleeping at their house with the dog. What should one night cost?",
   "A3": "A family wants their dog to stay in the sitter’s home. What daily boarding rate works?",
   "A4": "The owner has three dogs at one address. What should each additional dog cost?",
   "A5": "A dog can’t be left alone during the workday. What should the sitter charge for continuous care?",
   "B1": "My neighbors want two daily visits for three cats. Do I charge per cat or per trip?",
   "B2": "I'm staying with a dog who can't be left alone. What fee covers the shifts I'll miss?",
   "B3": "The owner added injections after we agreed. How much should I add for timed medication visits?",
   "B4": "My cousin insists on paying after I boarded her puppy all week. What amount should I accept?",
   "B5": "A regular wants Christmas week at last year's rate. What holiday premium should I quote?",
   "C1": "How many daytime visits should my overnight dog sitting price include?",
   "C2": "Should I charge for each additional pet in the same house?",
   "C3": "How much more should I charge if the dog can’t be left alone for two hours?",
   "C4": "Do I charge another day when the owner’s flight home gets delayed?",
   "C5": "Should I give my regular dog walking client a discount for a week of sitting?"
  },
  "tutoring": {
   "A1": "A high school student will help a younger neighbor with homework. What hourly rate fits a beginner?",
   "A2": "A certified teacher is taking private students after school. How much is their classroom experience worth hourly?",
   "A3": "A tutor knows their elementary math rate. How much more should they charge for calculus?",
   "A4": "A family wants lessons at home across town. How much should the tutor add for travel?",
   "A5": "Two classmates want to share an hour. What should each family pay?",
   "B1": "I'm a college freshman tutoring a middle schooler. What starting hourly rate can I justify?",
   "B2": "My first SAT student needs custom practice tests. What lesson price covers my prep?",
   "B3": "Two classmates want to split a private lesson. How much should each pay?",
   "B4": "My student's parent canceled while I was driving over. Should I charge for today?",
   "B5": "An agency offers $25 per session across town. Is that enough after travel?",
   "C1": "Should I include custom lesson preparation in my hourly rate?",
   "C2": "How much should I add for driving to a student’s home?",
   "C3": "What should each family pay if two students share the same hour?",
   "C4": "Should I bill for a session a regular student cancels ten minutes before it starts?",
   "C5": "How much homework help by text should I include between lessons?"
  },
  "photography": {
   "A1": "A hobbyist has their first paid portrait inquiry. What should they quote for a one-hour shoot?",
   "A2": "A family wants a short holiday mini session. What price makes the shorter booking worthwhile?",
   "A3": "A couple wants eight hours of wedding coverage. What should the photographer quote for the day?",
   "A4": "The client expects edited photos after the shoot. How much editing time should the package price cover?",
   "A5": "A client wants extra digital images beyond the package. What should each additional photo cost?",
   "B1": "My friend wants me to photograph her wedding. What should I quote without a wedding portfolio?",
   "B2": "A realtor wants twenty edited shots by morning. What should I charge for the rush?",
   "B3": "A brand wants to use my existing picture on packaging. What license fee should I quote?",
   "B4": "The family picked 35 images from my ten-photo package. What should I charge for the extras?",
   "B5": "A wedding photographer offered me $250 to be their second shooter all day. Should I accept?",
   "C1": "How many edited photos should I promise for a one-hour family session?",
   "C2": "Should I offer a lower price to a friend who wants me to photograph their wedding?",
   "C3": "How much should I charge when the reception runs past my booked hours?",
   "C4": "What should extra retouched images cost after the client picks more than their package allows?",
   "C5": "Should a business pay extra to use my headshots in an advertising campaign?"
  },
  "video editing": {
   "A1": "A freelancer has only edited personal projects. What hourly rate should they quote their first client?",
   "A2": "A creator sends an hour of footage for a ten-minute YouTube video. What flat fee covers editing?",
   "A3": "A business wants captioned social clips under a minute. What should each finished clip cost?",
   "A4": "A channel wants four videos every month. What monthly fee should the editor propose?",
   "A5": "The client keeps requesting changes after delivery. What should the editor charge for another revision?",
   "B1": "A podcaster wants ten shorts from two hours of footage. What should I quote for the batch?",
   "B2": "My client requested a fourth cut after approval. How much should I bill for revisions?",
   "B3": "A creator offered me a monthly retainer for unlimited edits. What output limit makes it viable?",
   "B4": "I'm new and one minute takes me all day. Should I charge clients for every hour?",
   "B5": "They want editable files after delivery. What should I charge to hand over the project?",
   "C1": "Should I quote by hours of raw footage or minutes of finished video?",
   "C2": "How many rounds of revisions should my base price cover?",
   "C3": "What discount makes sense for a creator promising weekly uploads?",
   "C4": "Should I charge for a complete recut when the client changes the music after approval?",
   "C5": "How much extra should I charge to turn the finished video into three vertical clips?"
  },
  "UGC": {
   "A1": "A creator with few followers gets their first brand inquiry. What should one unposted product video cost?",
   "A2": "A brand wants three months of paid advertising rights for the video. What usage fee applies?",
   "A3": "The brand wants three videos together. What package price should the creator offer?",
   "A4": "The buyer wants all raw footage alongside the edit. How much extra should the creator charge?",
   "A5": "A brand also wants access to the creator’s followers. What should a sponsored post cost?",
   "B1": "A skincare brand offered free product for three videos. What cash fee should I counter with?",
   "B2": "The brand wants perpetual ad rights to my organic clip. What should I charge for that license?",
   "B3": "They want to run ads through my account for thirty days. How much extra should I ask?",
   "B4": "My client wants raw footage to make their own cuts. How much extra is that worth?",
   "B5": "A sponsor wants six months without competitor deals. What fee covers the work I'd turn down?",
   "C1": "Is keeping the product enough payment for my first brand video?",
   "C2": "What should I charge for the brand to run my video as an ad for 90 days?",
   "C3": "How much extra should I charge to let the brand run ads through my account?",
   "C4": "What should I charge when the brand asks for all the raw clips after delivery?",
   "C5": "Should I charge for a reshoot when the brand changes the approved script?"
  },
  "house cleaning": {
   "A1": "A cleaner is starting independently after working for a company. What hourly rate should they quote?",
   "A2": "A homeowner wants a fixed price for a standard three-bedroom, two-bath clean. What should the total be?",
   "A3": "The house hasn’t been cleaned in months. How much more should the initial deep clean cost?",
   "A4": "The homeowner wants service every other week. What should each maintenance visit cost?",
   "A5": "A tenant needs an empty apartment cleaned before inspection. What flat fee covers a move-out clean?",
   "B1": "My first weekly client hasn't cleaned in months. What should I quote for the initial deep clean?",
   "B2": "A landlord needs an empty apartment cleaned before move-in, appliances included. What flat price should I give?",
   "B3": "My regular client added laundry and dishes. How much should I raise her recurring fee?",
   "B4": "I brought a helper and we finished in half the time. How many hours should I bill?",
   "B5": "I clean vacation rentals. What same-day turnover fee covers washing linens offsite?",
   "C1": "How much more should the first clean cost than regular maintenance?",
   "C2": "Should I quote a flat price before seeing the condition of the house?",
   "C3": "How much should I add for cleaning inside the oven?",
   "C4": "Should I renegotiate mid-clean when pet hair doubles the time I estimated?",
   "C5": "Should I keep the weekly price when a regular client switches to monthly cleans?"
  },
  "lawn mowing": {
   "A1": "A teenager is using a neighbor’s mower for a small yard. What should one cut cost?",
   "A2": "A homeowner describes a one-acre lot. What should a mowing service quote per visit?",
   "A3": "The grass is knee-high after months of neglect. How much should the first cut cost above normal?",
   "A4": "The customer expects edging and trimming with mowing. How much should those extras add?",
   "A5": "A neighbor wants weekly mowing all summer. What monthly price should the mower offer?",
   "B1": "I'm thirteen using my neighbor's mower. What should I ask for her small yard each week?",
   "B2": "The grass is knee-high for my first cut. What surcharge covers multiple passes and hauling?",
   "B3": "A landlord wants six scattered lots mowed. What bid covers my travel and unloading at each stop?",
   "B4": "My customer expects edging and blowing with every cut. What should I quote for the whole visit?",
   "B5": "Rain doubled my mowing visits last summer. What monthly price can I offer this season?",
   "C1": "What minimum should I charge for a tiny lawn across town?",
   "C2": "Should my mowing price include edging and blowing off the driveway?",
   "C3": "How much extra should the first cut of an overgrown yard cost?",
   "C4": "What should I charge when the owner asks me to bag and haul clippings halfway through?",
   "C5": "Should each cut cost more if my weekly customer switches to every other week?"
  },
  "pressure washing": {
   "A1": "A homeowner wants a two-car concrete driveway cleaned. What should the contractor quote for the job?",
   "A2": "A client wants siding washed on a two-story house. How much should the extra height add?",
   "A3": "A contractor has measured a large concrete patio. What rate should they apply per square foot?",
   "A4": "A customer only needs a short walkway washed. What minimum charge covers bringing the equipment out?",
   "A5": "A driveway has stubborn oil stains. How much should the contractor add for stain treatment?",
   "B1": "I rented a washer for one driveway. How much do I need to charge to break even?",
   "B2": "A customer wants their siding washed too. What price should I add to my driveway quote?",
   "B3": "Oil stains remained after I cleaned the concrete. Should I discount the invoice?",
   "B4": "A property manager wants quarterly storefront washes after closing. What should I quote per visit?",
   "B5": "I have the home's floor area. What square footage should I use to price exterior washing?",
   "C1": "What minimum covers setup and travel for a small front walkway?",
   "C2": "Should I count both stories when calculating the wash price for a house?",
   "C3": "Should my driveway quote include the sidewalk out front?",
   "C4": "Should I charge separately for treating oil stains that remain after the first wash?",
   "C5": "How much should I charge to add a patio while my equipment is already set up?"
  },
  "painting a house": {
   "A1": "The homeowner supplies all the paint. What should the painter quote for labor alone?",
   "A2": "A customer gives only the house’s floor area. How can the painter price all interior walls?",
   "A3": "A two-story exterior requires ladder work. How much extra should the painter quote for difficult access?",
   "A4": "The existing paint is peeling badly. What should the painter add for scraping and preparation?",
   "A5": "The owner wants ceilings and trim painted too. How much should that add to a walls-only quote?",
   "B1": "The homeowner supplies paint. What labor-only bid should I give for repainting three bedrooms?",
   "B2": "The exterior is peeling under the eaves. What allowance should I include for scraping from ladders?",
   "B3": "They picked white over dark red after I quoted two coats. Who pays for the third?",
   "B4": "I know the home's floor area. What surface area should I use to price walls alone?",
   "B5": "My crew painted the house faster than expected. Should I reduce our agreed flat price?",
   "C1": "Should my square-foot rate apply to floor area or actual painted surface?",
   "C2": "Should I include the paint in my quote if the homeowner hasn’t picked a brand?",
   "C3": "Should I price ceilings and trim separately from walls?",
   "C4": "How much patching should my price cover before I charge extra for repairs?",
   "C5": "Who pays for a third coat when the old color still shows through?"
  },
  "3D printing": {
   "A1": "A friend wants a small print from a ready-made file. What should the hobbyist charge beyond filament?",
   "A2": "A lightweight part will occupy the printer for 30 hours. What machine-hour rate should the maker use?",
   "A3": "The customer has a sketch but no printable model. What separate design fee should the maker quote?",
   "A4": "A buyer wants 50 identical parts. What unit price makes the batch worthwhile?",
   "A5": "A maker sells printed toys at a market. What retail price leaves a profit per toy?",
   "B1": "My friend sent a ready-made STL. What should I ask for a twelve-hour print using little filament?",
   "B2": "I spent longer modeling a replacement knob than printing it. How should I price design work?",
   "B3": "Two prints failed before I delivered a good one. Should I include the failures on their bill?",
   "B4": "A shop wants 100 identical miniatures. What wholesale unit price still covers my hand finishing?",
   "B5": "I pay monthly for commercial model rights. How much should each sale contribute when demand varies?",
   "C1": "How much should I charge per machine hour when a print runs unattended overnight?",
   "C2": "What should I charge for designing the model if the customer only has a sketch?",
   "C3": "Should I charge a friend more than the cost of filament?",
   "C4": "Who pays for wasted filament when the print fails halfway through?",
   "C5": "What discount should I offer for ten identical parts that fit on one build plate?"
  },
  "a loaf of sourdough": {
   "A1": "Neighbors want to buy a home baker’s usual plain loaf. What price should the baker start with?",
   "A2": "A baker knows ingredient costs. How much labor should each loaf cover when several ferment together overnight?",
   "A3": "A customer wants jalapeño cheddar sourdough. What premium should the baker add for inclusions?",
   "A4": "A baker offers a smaller loaf alongside the full size. What should the smaller one cost?",
   "A5": "A café wants a dozen loaves weekly for resale. What wholesale price works per loaf?",
   "B1": "My neighbors want my first homemade loaves. What can I ask compared with the local bakery?",
   "B2": "I bake four loaves together over two days. How much labor should I allocate per loaf?",
   "B3": "Customers keep asking for jalapeño cheddar. What should I add to my plain loaf price?",
   "B4": "A café wants twenty loaves every Friday. What wholesale price still pays me for delivery?",
   "B5": "I sold half my market batch. What price covers stall fees and expected leftovers next time?",
   "C1": "Which hours of a two-day fermentation should count as paid labor?",
   "C2": "How should I split oven costs when I bake four loaves at once?",
   "C3": "How much extra should I charge for a cheddar jalapeño loaf?",
   "C4": "Should I keep charging friends my introductory price once they start ordering every week?",
   "C5": "What wholesale price leaves me a profit if a café wants a dozen loaves weekly?"
  },
  "brownies": {
   "A1": "A student is selling individually wrapped brownies at a school bake sale. What should one square cost?",
   "A2": "A neighbor wants an entire 9-by-13 pan. What should the baker charge for the tray?",
   "A3": "A customer wants a dozen boxed brownies for a party. What should the baker charge per box?",
   "A4": "The baker is adding premium chocolate and loaded toppings. How much extra should each brownie cost?",
   "A5": "A home baker knows the batch cost. What markup should they use to pay themselves for baking?",
   "B1": "A coworker wants a whole tray instead of individual brownies. What should I charge for the pan?",
   "B2": "We're fundraising at school. What price per square hits our goal if we sell out?",
   "B3": "The bride wants 120 individually wrapped favors. What should I quote including cutting, decorating and packaging?",
   "B4": "I'm selling at a café on consignment. What sticker price leaves enough after their commission?",
   "B5": "My boxed mix yields nine big brownies or sixteen small ones. What should each size cost?",
   "C1": "How many saleable portions should I price into a 9-by-13-inch pan?",
   "C2": "How much less should I charge for a whole tray than for individually sold squares?",
   "C3": "What surcharge covers premium chocolate and toppings?",
   "C4": "Should I requote when the customer asks for each brownie wrapped separately after I start baking?",
   "C5": "What discount can I afford for a party order of six dozen?"
  }
 },
 "cases": [
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1ykyth3",
   "summary": "Watching best friend's baby 4 days a week while friend is broke; worries about gas costs.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1yj9o4t",
   "summary": "Salaried nanny with guaranteed hours asked to do a 28 hour stretch including overnight sleep.",
   "votes": [
    [
     "A3",
     "B4"
    ],
    [
     "A3",
     "B4"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1xuvkvm",
   "summary": "Former nanny in the UK asked by a friend of a friend to sit occasionally.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1xovkas",
   "summary": "Critical care nurse wants side work caring for medically complex children at home.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1xgc6cy",
   "summary": "Two client families with different rates want one joint evening of care.",
   "votes": [
    [
     "B3"
    ],
    [
     "B3"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1wpv9xt",
   "summary": "New sitter wonders about charging more when a child needs far more care than described.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1wkmbnd",
   "summary": "New sitter in Greece watching a 9 year old now and then.",
   "votes": [
    [
     "A1",
     "B1"
    ],
    [
     "A1"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1wgt3tj",
   "summary": "Overnight sleep was interrupted by kids and parent calls; should the flat sleep fee stand.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1wb1z07",
   "summary": "Neighbor not a sitter asked to do school runs and short care; unsure how to price driving.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1w6mdkg",
   "summary": "Daily preschool pickup and two hours of care for a friend's child.",
   "votes": [
    [
     "A4"
    ],
    [
     "A4"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1vt83yu",
   "summary": "Quoted for one child, then learned a second family's child joins; unsure how to ask more.",
   "votes": [
    [
     "A2",
     "B3"
    ],
    [
     "A2"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1vl4f9q",
   "summary": "Teen with volunteer experience watching a 2 year old tonight.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1vilyfr",
   "summary": "Teen mother's helper moving to solo babysitting for the same family.",
   "votes": [
    [
     "A1",
     "B1"
    ],
    [
     "A1",
     "B1"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1vcflyp",
   "summary": "Parents keep returning at 3 or 4 am; sitter wants a late surcharge.",
   "votes": [
    [
     "B2"
    ],
    [
     "B2"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1v66sgm",
   "summary": "Teacher about to watch six kids in minutes with no price set.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1um1sqh",
   "summary": "Friend agreed to a day rate for a 13 hour day with an infant.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1uhgrah",
   "summary": "New client wants a short morning sit plus an hour long school drive.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1uatp96",
   "summary": "EMT sitter with six years experience thinks current rate is too cheap.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1txasrj",
   "summary": "Overnight with four kids from school pickup to next morning; family suggested a figure.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1tuh152",
   "summary": "Mom with own baby would watch a neighbor's infant weekday afternoons.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1t8lxfy",
   "summary": "First full weekend with three kids including an infant.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1t3adlt",
   "summary": "Kind clients with a newborn cancel last minute again; waive or warn.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1sz93hf",
   "summary": "First overnight with an infant and toddler, 6pm to 8am.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1sxjhc6",
   "summary": "Parent of a 7 year old planning summer morning babysitting at home.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1suxps3",
   "summary": "Child will be asleep the whole time; should the hourly rate drop.",
   "votes": [
    [],
    [
     "A3",
     "B4"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1snckf2",
   "summary": "Summer care for three boys; local average seems higher than current pay.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1sn4ik6",
   "summary": "Teen offering full days with a newborn for a mother with postpartum depression.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1smg5wb",
   "summary": "ECE student asked for short pickups around speech therapy; may clash with job.",
   "votes": [
    [
     "B5"
    ],
    []
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1slhb7h",
   "summary": "Took a discount for one child; now both kids plus own baby in summer.",
   "votes": [
    [
     "A2"
    ],
    [
     "A2"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1si416l",
   "summary": "Five day live-in job with a toddler in NYC; wants a weekly total.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1rwwxfd",
   "summary": "Nurse on leave asked to care for a tube fed child at home; mom says pick the pay.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1rk16j7",
   "summary": "New sitter in Kentucky with a toddler and occasional older kids.",
   "votes": [
    [
     "A1",
     "B1"
    ],
    [
     "A1",
     "B1"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "babysitting",
   "id": "1ri5uhs",
   "summary": "Asked to watch newborn twins at night; has not met them, 30 minute drive.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1yilqn4",
   "summary": "Asking for their mom, offered a day rate for holiday constant care of a dog in Malibu.",
   "votes": [
    [
     "A5"
    ],
    [
     "A5"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1xjlwn5",
   "summary": "Veteran sitter caring for a frail blind dog under strict rules wonders about a constant care rate.",
   "votes": [
    [
     "A5"
    ],
    [
     "A5"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1vm18or",
   "summary": "Took a client's sick dog to an emergency vet mid sit; no prior agreement on extras.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1vgybv7",
   "summary": "App sitter realizes walks during overnights make the stay nearly free.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1v5vaf0",
   "summary": "Walks neighbor's dog for pay; neighbor now watches theirs for free.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1u65clq",
   "summary": "Babysitting family asks for a week of house and pet sitting.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1so47z4",
   "summary": "Two referred two week jobs with multiple daily visits; keep per visit rate or discount.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1simefk",
   "summary": "Client cancelled a week long sit the night before; sitter has no cancellation policy.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1s4pnz1",
   "summary": "Is the extra pet fee per hour or per booking.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1r2mg2t",
   "summary": "Friend's three cats with complex diets and a critical owner; decline or charge more next time.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1qd4iw4",
   "summary": "Boarding sitter switched from per 24 hours to per night; worried about overcharging.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1pr2k67",
   "summary": "Chicago boarder wants clients who pay $100 a night; where to find them.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1pbz7bj",
   "summary": "After 16 nights with escaping dogs and an injury, owner asks for an invoice.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1p364h4",
   "summary": "Five hour visit request on Thanksgiving between drop in and overnight prices.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1oz1bme",
   "summary": "Coworker wants check-ins for two dogs and three cats; sitter usually does overnights.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1oq734z",
   "summary": "A few nights with one dog plus daytime visits.",
   "votes": [
    [],
    [
     "A2"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1oaa3fl",
   "summary": "Has dog sat neighbors for whatever they paid; now new neighbors want a price.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1o61aj9",
   "summary": "Per night pricing ignores daytime hours at the start and end of house sits.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1n5kdga",
   "summary": "Cat sitter will work remotely from client's home all day; charge as two visits or more.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1n0v0rr",
   "summary": "New boarder bitten and damaged by a dog; wants contract terms for vet and damage.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1mzrb4x",
   "summary": "Client's dog needs eye drops every five hours overnight.",
   "votes": [
    [
     "B3"
    ],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1movpkr",
   "summary": "Request for late night sits that block overnight bookings; may decline.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1ml3fbc",
   "summary": "Five day stay with two dogs, no walks needed.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1mkfmqz",
   "summary": "Ten nights with four dogs and a cat over Labor Day while working a job.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1mbbrxu",
   "summary": "Regular short cat jobs become 12 days with meds and 20 planters.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1m6zmwm",
   "summary": "Busy home boarder considering a cleaning fee and damage bond for existing clients.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1m50jt7",
   "summary": "Month long discounted sit; client adds mowing the lawn twice.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1lvxqld",
   "summary": "Full time puppy care with walks and training class runs for night shift owners.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1lvqz56",
   "summary": "Seven days of a lunch visit and overnights for one dog and three cats.",
   "votes": [
    [],
    [
     "A2"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "pet sitting",
   "id": "1lrjl0b",
   "summary": "Per pet nightly pricing gives a 13 day total that feels too large.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "tutoring",
   "id": "1yb0c0l",
   "summary": "Tutoring nephew 13 sessions a month for a sister who pays late; wants to ask for more.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "tutoring",
   "id": "1ya2ouu",
   "summary": "Science graduate with old chemistry tutoring experience has one new high school client.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "tutoring",
   "id": "1o32qr3",
   "summary": "Student asked by a classmate friend for weekly English tutoring.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1ylkmc7",
   "summary": "Concert shooter quoted an elopement, client pushed back to $100-150; wonders if first quote was fair.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1y5lcl6",
   "summary": "Friend holiday shoot with $85 venue fee; weighing friend discount against usual $200 rate and mutual favors.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1xxfj2p",
   "summary": "Film photography student urged by a classmate to sell prints; no idea how to start or price.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1xu5pz2",
   "summary": "Product photographer now getting event and wedding inquiries and does not know how to price them.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1xt7qey",
   "summary": "Beginner asked to shoot an event, wants a number to quote.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1xt6xmu",
   "summary": "Caterer wants photo and video at a thousand guest event in a week, 120 km round trip.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1xnuzwa",
   "summary": "Veteran fashion photographer, former agent retired, cannot price on call shoots for a menswear brand.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1xh25mc",
   "summary": "Free school sports shooter now has seven portrait inquiries; local seniors cost $300-450.",
   "votes": [
    [
     "A1"
    ],
    [
     "A1"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1x44y08",
   "summary": "Client wants full copyright, unlimited use and RAW files; what to add beyond shooting fee.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1x38l63",
   "summary": "Car photographer ready to charge but cannot find paying clients, considering free shoots for dealers.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1wv6f87",
   "summary": "Moving from hobby to pro; friend wants pregnancy photos and will pay.",
   "votes": [
    [
     "A1"
    ],
    [
     "A1"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1wsyryk",
   "summary": "NYC portrait shooter found a wide hourly range online and wants a hourly or flat number.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1wj25se",
   "summary": "Returning shooter asked for rowing team photos; flat fee plus editing hours, and which lens.",
   "votes": [
    [
     "A4"
    ],
    [
     "A4"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1wcg9n6",
   "summary": "Macro and landscape shooter did a first proposal shoot; is quality good enough and what to charge.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1w53v9u",
   "summary": "Planner who refers good weddings asks for two short setup shoots; charge, discount, or free.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1vlqyo0",
   "summary": "Offered a work event: three hours shooting plus a few hours editing, solo.",
   "votes": [
    [
     "A4"
    ],
    [
     "A4"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1vlqned",
   "summary": "Beginner sees others price shoots very low; wants car dealer work.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1va113e",
   "summary": "Builder wants to license a few landscape project photos of a high end home.",
   "votes": [
    [
     "B3"
    ],
    [
     "B3"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1v4p1qa",
   "summary": "First out of town wedding 4.5 hours away; mileage adds $512, also unsure about hotel.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1urja27",
   "summary": "Second paid gig: prom shoot of eight boys, 100 edited photos; feels unworthy to ask.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1ur6ubm",
   "summary": "Gig photographer with entry gear asked to shoot a friend's wedding; needs money.",
   "votes": [
    [
     "B1"
    ],
    [
     "B1"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1ugqxor",
   "summary": "Asks fair pricing for interior design photography and lighting advice.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1ub60sj",
   "summary": "Alaska guide gave employer hard won glacier photos; wonders if they should have charged.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1tj0hb7",
   "summary": "Student with entry gear and a portfolio site wants summer freelance rates.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1thqgji",
   "summary": "Teacher referred them to a charity golf day, 10am to evening; organizer insists on paying.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1tfu55j",
   "summary": "Amateur shot cars at a festival; can they ask owners for money or just credit.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1tf4abl",
   "summary": "One year in, bought a pro camera; hourly rate plus whether to charge editing and distance.",
   "votes": [
    [
     "A4"
    ],
    [
     "A4"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1tdzerm",
   "summary": "Videographer asked to shoot photo and video at a friend's family wedding, about two hours.",
   "votes": [
    [
     "B1"
    ],
    [
     "B1"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1tbn91u",
   "summary": "Food and product photographer torn between day rate and per product pricing.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1t5zvxn",
   "summary": "Group client paid $350 for 1.5 hours and now wants all the RAW files.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1t5r22y",
   "summary": "Wedding videographer took a few photos and wants to add photography packages.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1sjoxad",
   "summary": "About 45 photos for a friend's band with a small portfolio.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1rwanqs",
   "summary": "Golf club wants prints of five old trophies photographed over 8-10 hours.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1rvpyyr",
   "summary": "Adding a welcome party add-on beside the rehearsal dinner add-on; same rate or not.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1rj77yu",
   "summary": "Sports shooter asked to cover a 240 guest club dinner, about six hours, flat or hourly.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1r7rwku",
   "summary": "Reviewing a photo business contract; whether to bill editing separately from shooting hours.",
   "votes": [
    [
     "A4"
    ],
    [
     "A4"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1r36ln0",
   "summary": "Staff multimedia shooter gets first private senior session request, 2-3 hours, two locations.",
   "votes": [
    [
     "A1"
    ],
    [
     "A1"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1r2fdd0",
   "summary": "Has a set rate with 25-35 photos and fast turnaround; wonders if it should change.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1qxy5r1",
   "summary": "Asked for a lump sum to cover several youth sporting events of four plus hours.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1qxhif8",
   "summary": "UK beginner wedding photographer asks whether to charge at first and about second shooting.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1qnrpo6",
   "summary": "Two hour graduation shoot, 48 edits plus all unedited files; wants a typical price.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1qd9cg1",
   "summary": "Viral TikTok filled bookings; couple from engagement shoot wants a small wedding 90 minutes away.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "photography",
   "id": "1ocpqvm",
   "summary": "Virginia wedding photographer unsure whether digital galleries need sales tax.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "UGC",
   "id": "1y5o2b9",
   "summary": "Food creator with 40k followers asked for rates on TikToks with a year of Spark Ads rights.",
   "votes": [
    [
     "A2",
     "B3"
    ],
    [
     "A2",
     "B3"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "UGC",
   "id": "1xyx7tl",
   "summary": "Beginner UGC creator unsure whether to price reviews, raw footage, voiceovers and ad videos separately.",
   "votes": [
    [
     "A4",
     "B4"
    ],
    []
   ]
  },
  {
   "stage": 1,
   "job": "UGC",
   "id": "1xptxiy",
   "summary": "Pet page with 10k followers asked by a cat food brand for two videos with perpetual paid usage.",
   "votes": [
    [
     "B2"
    ],
    [
     "A3",
     "B2"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "UGC",
   "id": "1x7ea5e",
   "summary": "Niche creator with past big brand deals offered $250 for crossposted unboxing plus ad use; bad at negotiating.",
   "votes": [
    [
     "A5"
    ],
    [
     "A5"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "UGC",
   "id": "1x5tjhl",
   "summary": "YouTube Shorts channel with huge recent views considering €3,000 for an app mention.",
   "votes": [
    [
     "A5"
    ],
    [
     "A5"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "UGC",
   "id": "1wuzvm6",
   "summary": "Brand wants to run an existing video as an ad; include the creation fee or only usage.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "house cleaning",
   "id": "1y8ee0l",
   "summary": "Cleaner pricing an unseen 2,000 sq ft deep clean, asking crew size, hours, fixed or range, and dirt surcharges",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "house cleaning",
   "id": "1y5hi0r",
   "summary": "Cleaner quoting a monthly deep clean and organizing for a 2,500 sq ft home with dogs, plus pressure washing",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "house cleaning",
   "id": "1xk2fg9",
   "summary": "Returning cleaner spent 11 hours and 100 dollars of supplies on a filthy rental turnover, billing after the job",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "house cleaning",
   "id": "1xisldc",
   "summary": "Tenant who cleaned a hoarder house for the landlord and got hurt needs a price for a payment dispute",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "house cleaning",
   "id": "1we0dw5",
   "summary": "Solo cleaner pricing a first visit at 2,300 sq ft with cats and buildup, client supplied products only",
   "votes": [
    [
     "A3",
     "B1"
    ],
    [
     "A3",
     "B1"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "house cleaning",
   "id": "1tmqqkh",
   "summary": "New cleaner spent a full day on an oven full of mouse droppings and needs a price",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "house cleaning",
   "id": "1phf98v",
   "summary": "Employee asked by boss to name a price for cleaning a filthy oven, fridge and kitchen floor",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "lawn mowing",
   "id": "1vxi8hk",
   "summary": "Offered a steep overgrown 0.12 acre lot and unsure of price or which tools to rent",
   "votes": [
    [
     "A3",
     "B2"
    ],
    [
     "A3"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "lawn mowing",
   "id": "1vgqzpd",
   "summary": "New lawn business charged 80 for a small overgrown yard taking 75 minutes, wants fair to both sides",
   "votes": [
    [
     "A3",
     "B2"
    ],
    [
     "A3"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "lawn mowing",
   "id": "1u5u8p5",
   "summary": "Seventeen year old starting door to door mowing proposes 15 plus 50 per acre",
   "votes": [
    [
     "A2"
    ],
    []
   ]
  },
  {
   "stage": 1,
   "job": "lawn mowing",
   "id": "1qpo3y9",
   "summary": "Neighbor wants him to take over two acres of mowing and trimming with neighbor equipment",
   "votes": [
    [
     "A2",
     "B4"
    ],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pressure washing",
   "id": "1xknyzs",
   "summary": "New pressure washer giving first quote on 184 feet of algae covered fence after asking chatbots",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pressure washing",
   "id": "1vl41zx",
   "summary": "Part time washer wants a per square foot price for a 6,400 sq ft driveway",
   "votes": [
    [
     "A3"
    ],
    [
     "A3"
    ]
   ]
  },
  {
   "stage": 1,
   "job": "pressure washing",
   "id": "1uohmfc",
   "summary": "First paid soft wash of an HOA retaining wall, invoice not sent, asks if HOA work earns more",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pressure washing",
   "id": "1u59hpf",
   "summary": "Asks price to wash a walkway, driveway and surrounding brick walls, photos not attached",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pressure washing",
   "id": "1ssyuby",
   "summary": "Novice washer with borrowed gear pricing moss covered patio and walls, unsure of time and gas",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pressure washing",
   "id": "1sa2h45",
   "summary": "Agreed to 325 for roof, siding and driveway on first job and asks what to watch for",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pressure washing",
   "id": "1s9y5np",
   "summary": "Quoted 440 pounds for driveway and patio treatment, talked down to 400",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pressure washing",
   "id": "1ryras7",
   "summary": "Caregiver charged a neighbor 150 for an 8 hour driveway wash, she was upset, cut to 100",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "pressure washing",
   "id": "1qjc5zp",
   "summary": "Possible job cleaning 3,112 square meters of moldy outdoor basketball courts",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "painting a house",
   "id": "1xi3k9l",
   "summary": "Asks for a rough range to repaint exterior trim from photos, unclear if painter or owner",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "painting a house",
   "id": "1wkxns8",
   "summary": "Former company painter now solo prices two exterior doors and drip edge on a small house",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "painting a house",
   "id": "1vo0cno",
   "summary": "Painter asks whether others charge by hour, square foot, room or job, and who buys paint",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "painting a house",
   "id": "1uwahk1",
   "summary": "Unemployed amateur asked by an acquaintance to paint a laundry room and move shelving, thinks 20 an hour",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "painting a house",
   "id": "1twx8qw",
   "summary": "Painter opening a business with a brother keeps quoting low and fears losing jobs",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "painting a house",
   "id": "1trffbu",
   "summary": "Painter thinking 7,000 CAD to wash and paint a house two coats with premium paint",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "painting a house",
   "id": "1tjpr2e",
   "summary": "Amateur painter on a friend price job out of town needs to price a change order after scope grew",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "painting a house",
   "id": "1t3u93n",
   "summary": "Pricing a 900 sq ft condo repaint, walls and baseboards, one ceiling",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "3D printing",
   "id": "1yh4qm5",
   "summary": "Printing 60 covers and 500 plugs for partner's father's work project; has filament and hours, unsure how to combine.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "3D printing",
   "id": "1mwszrv",
   "summary": "Coworkers all want a designed keychain; $5 supplies and an hour each, wants fair not profit.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "a loaf of sourdough",
   "id": "1uenk5m",
   "summary": "Wants to cover ingredient cost on sourdough loaves for friends; checks a proposed price.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 1,
   "job": "a loaf of sourdough",
   "id": "1osarji",
   "summary": "Moving from a pay what you can bread stand to specific preorders; uncomfortable charging neighbors.",
   "votes": [
    [
     "A1"
    ],
    [
     "A1"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1y8cyqc",
   "summary": "Aunt asked to watch infant niece three days a week in NYC for a well off sister.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1y26wzy",
   "summary": "Watching a 10 year old over a four day weekend with school runs.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1xsv87l",
   "summary": "Experienced sitter planning group care for kids from several families in a high cost area.",
   "votes": [
    [
     "B3"
    ],
    [
     "B3"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1xbrkpi",
   "summary": "Family friend's nanny quit; sitter takes on more hours with two young kids in LA.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1x7mgly",
   "summary": "College student must quote a rate to a single mom for evenings and weekends.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1x76fi4",
   "summary": "Teacher quoting a 16 day flat rate to run a household with teens and pets.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1x5drzv",
   "summary": "Asked to watch about eight kids at a party with parents home.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1w59p1h",
   "summary": "First overnight with a baby who sleeps through; flat rate or hourly sleep rate.",
   "votes": [
    [
     "A3",
     "B4",
     "C2",
     "C3"
    ],
    [
     "A3",
     "B4",
     "C2",
     "C3"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1w3y4ig",
   "summary": "Bay Area sitter considering a late night surcharge for weekend bookings.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1vs395g",
   "summary": "Former nanny doing a 16.5 hour overnight with three older kids in Texas.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1vmiz19",
   "summary": "Neighbor's child joining an existing small group; family's neighbor asked the rate.",
   "votes": [
    [
     "B3"
    ],
    [
     "B3"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1vj4f0f",
   "summary": "Family offered a rate for four kids; sitter fears it is too much.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1v62w7m",
   "summary": "First paid sitting: full time afternoons with an autistic 3 year old plus dogs.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1ulslfy",
   "summary": "Someone pricing a certified teen sitter by number of children.",
   "votes": [
    [
     "A2",
     "C1"
    ],
    [
     "A2",
     "C1"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1u9fpwe",
   "summary": "Possible job watching four school age boys.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1u8o0v0",
   "summary": "One time evening adding two visiting cousins to regular kids.",
   "votes": [
    [
     "A2",
     "C1"
    ],
    [
     "A2",
     "C1"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1u430qb",
   "summary": "Long time sitter entering a medical program wants higher rates for new families.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1trl22q",
   "summary": "Nanny with ABA background and lesson planning checks full time rates.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1tg68wv",
   "summary": "Earlier accepted a low rate for four kids; now asked to sit at the home.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1tfgifr",
   "summary": "Wants to bump rate for two kids on a weekend but fears it is too high.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1tcdsxi",
   "summary": "Low paid preschool assistant offering babysitting to wealthy class families.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1t4niqx",
   "summary": "Sister insists on paying for toddler care; sitter does not want to ask too much.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1t2uluk",
   "summary": "Already did a two night job with kids and dogs, paid own gas and food, no price set.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1t2b5ty",
   "summary": "Bay Area teen with CPR and classroom hours scared to charge going rates.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1sx6xra",
   "summary": "Summer job with three elementary kids on Long Island; sees wide range of rates.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1sr8i23",
   "summary": "A year with a church family's four kids at a low rate; now needs more.",
   "votes": [
    [
     "C5"
    ],
    [
     "C5"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1sq3str",
   "summary": "NYC sitter meeting a new family tomorrow; how to price overnights and overtime.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1sm7qt9",
   "summary": "Part time nanny wonders about a higher rate for short occasional jobs.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1sf78qg",
   "summary": "Teen sibling now home during sits; charge for the extra kid or not.",
   "votes": [
    [
     "A2",
     "C1"
    ],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1s6lfpk",
   "summary": "New parent client hours late and silent; sitter considering a late fee mid job.",
   "votes": [
    [
     "B2",
     "C4"
    ],
    [
     "B2",
     "C4"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1s00xx5",
   "summary": "Father keeps pushing start time back as sitter arrives.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1rxa41o",
   "summary": "Watching husband's five nieces three afternoons a week unpaid; drained.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1rrkhh3",
   "summary": "Melbourne sitter comparing a family's split rate structure for a week away.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "babysitting",
   "id": "1rmn2ch",
   "summary": "Renegotiating a contract paying about $5 an hour for 12 hour shifts.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1yekcdr",
   "summary": "Six days with seven animals for a cheap family acquaintance who underpaid a past job.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1wz8tgk",
   "summary": "Overnight sitter asked for long multi hour daytime visits for two dogs over a holiday.",
   "votes": [
    [
     "C1"
    ],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1wmdn1m",
   "summary": "Ten year sitter unsure how to bill the final partial day of a stay.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1w3uwct",
   "summary": "Agreed to be dog handler at clients' wedding for free; now wonders about asking pay.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1w0rjhq",
   "summary": "Switched from per night to per 24 hours; returning clients pushed back and sitter backed down.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1vqqon0",
   "summary": "Cat sitter going solo wants to charge for exact visit times or set a boundary.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1v2knv2",
   "summary": "Sitter considering a fee for extra trips to return keys or collect cash.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1te6fi3",
   "summary": "Cat with feeding every two hours forces a switch to live-in pricing; drafting the message.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1td6020",
   "summary": "Regular babysitter asked to do twice daily pet check-ins 30 minutes away.",
   "votes": [
    [
     "A1"
    ],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1rnt1jc",
   "summary": "Puppy vomited mess on sitter and furniture; ask wealthy client for a small extra.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1rlsdop",
   "summary": "Client moving off the app offers more than sitter's usual rate.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1p759xf",
   "summary": "Does the late cancellation fee apply when the owner is mildly sick.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1oyndev",
   "summary": "Family friend asks for puppy care on sitter's only day off at short notice.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1ow5ekl",
   "summary": "Nanny asked to dog sit for employer's relative over a weekend.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1ow0sjt",
   "summary": "Professional sitter questions another sitter's paid meet and greet.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1os8p6h",
   "summary": "49 night job for loyal clients; how big a discount.",
   "votes": [
    [
     "C5"
    ],
    [
     "C5"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1opevry",
   "summary": "Former vet tech offered a month live-in with four cats; client will pay anything.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1oie01n",
   "summary": "House sit in a very dirty home with ungroomed dogs; surcharge next time.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1nxbb9h",
   "summary": "Live-in care for four rough playing bulldogs; owner cites old sitter's rate.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1nf39gc",
   "summary": "Needs a puppy surcharge figure before a meet and greet today.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1myeb35",
   "summary": "First full weekend dog sit with overnights and daytime trips 20 minutes away.",
   "votes": [
    [
     "A2",
     "C1"
    ],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1mrfgpr",
   "summary": "Building a booking website; should cats cost less than dogs.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1mqdolk",
   "summary": "Boarder used to big energetic dogs gets a tiny low energy poodle inquiry.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1mpcd1c",
   "summary": "Bitten by an undisclosed difficult dog with no price agreed; owner asks what he owes.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1max3wi",
   "summary": "Twice daily 30 minute visits for three cats.",
   "votes": [
    [
     "A1"
    ],
    [
     "A1"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1ma2n66",
   "summary": "Pet store worker asked to board a family friend's puppy at home for 15 days.",
   "votes": [
    [
     "A3"
    ],
    [
     "A3"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1m8fooy",
   "summary": "Simple 12 hour overnight for one crated dog.",
   "votes": [
    [
     "A2"
    ],
    [
     "A2"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1m8d82z",
   "summary": "Neighbor professor needs a month of care but cannot afford the usual day rate.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1m0ujsb",
   "summary": "Never walked dogs, many asking; going rate feels too pricey.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pet sitting",
   "id": "1lr2rp3",
   "summary": "Month long boarded puppy is not house trained despite owner's claim; daily cleanup and baths.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "tutoring",
   "id": "1wwh7u1",
   "summary": "Would-be test prep tutor checking rates an AI gave them.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "tutoring",
   "id": "1v5kfx8",
   "summary": "High schooler asked to tutor a 9 year old in French three times a week.",
   "votes": [
    [
     "A1"
    ],
    [
     "A1"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "tutoring",
   "id": "1sn5w4p",
   "summary": "Substitute teacher asked to tutor a student's sister in math.",
   "votes": [
    [],
    [
     "A2"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1yeep2s",
   "summary": "New animal and people portrait photographer knows local hourly range but doubts work is good enough to charge.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1y1j3tx",
   "summary": "Retired wedding photographer asked by a ten year old client to buy the digital files.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1xj1g7e",
   "summary": "Volunteer event photos later printed in a book without a contract; short on money but fears blacklisting.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1x9yxl8",
   "summary": "Long time hobby event shooter lands first freelance gig: 11 hour awards night, 12 hour turnaround.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1x3n9ml",
   "summary": "Runway shooter swamped by models asking for their photos; charge a fee, redirect, or watermark.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1x1cnz0",
   "summary": "Fan shots of a rap show caught organizers' eye; a magazine wants them; charge now or build ties.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1x058ga",
   "summary": "Asked to shoot a two hour goalkeeping clinic; only paid photo work was minimum wage at school.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1wzm2gh",
   "summary": "New full time portrait photographer deciding between full album fee and per photo downloads on Pixieset.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1wz68yx",
   "summary": "TFP shooter going freelance next year plans 300 euro for eight edited photos.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1wxd3k0",
   "summary": "Teen photographer in India asked by a friend to shoot used road bikes for listings.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1w6rrod",
   "summary": "Four years of events at $150 an hour; wants to raise and price weddings and parties.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1w68e6f",
   "summary": "Did employer picnic free; now asked for staff headshots, wants them to buy $300 of lights.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1vzl1vn",
   "summary": "Label wants a breakdown separating press photos from album and single cover license fees.",
   "votes": [
    [
     "B3"
    ],
    [
     "B3"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1vu8fcv",
   "summary": "One client wants seven families in one session; multiply the family rate or meet in the middle.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1vpx4w2",
   "summary": "Side gym photographer asked to quote a 9 hour wedding; editing takes weeks of spare time.",
   "votes": [
    [
     "A3",
     "A4"
    ],
    [
     "A3"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1vjl9z3",
   "summary": "London product photographer without a car; whether to pass taxi costs for heavy gear to clients.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1val8da",
   "summary": "Often underquotes; short easy interior shoot for a multinational restaurant brand.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1v3p68m",
   "summary": "Student photographer charged $360 for a 3 hour quince with 160 photos; feels underpaid.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1uawv5i",
   "summary": "Young amateur wants to sell photos at conventions.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1u1nh1v",
   "summary": "Local government wants a catalog and prices for single use nonexclusive stock photos.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1u0cr1v",
   "summary": "Daycare employer asks staff member to photograph an hour long kids musical.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1tw1sz9",
   "summary": "Asked for eight headshots and short video at a construction firm event, outside usual work.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1thx5ga",
   "summary": "Two pregnant friends want maternity shoots; gas, storage and software costs push them to charge.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1thm9z7",
   "summary": "Guest turned unpaid wedding photographer for a friend; how to raise payment and how much.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1tflv02",
   "summary": "Design student asked by the pizza shop they work at to quote a food shoot.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1tflr4u",
   "summary": "Charged $60 for a 40 minute graduation session with 30 images; asks what others charge.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1t8qs5h",
   "summary": "Two years in charging $40, told to raise; buying a new lens.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1t2tb5i",
   "summary": "Gave best friend and seven others a deep discount after long travel; some now want rush delivery.",
   "votes": [
    [
     "B2"
    ],
    [
     "B2"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1svdnt4",
   "summary": "Asked to quote interiors of four ranch houses, exteriors later; hourly or per house.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1stvgyt",
   "summary": "Two years in, asked to shoot a quinceanera at three locations.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1st7fcz",
   "summary": "Wedding photographer asked for a travel quote for a venue 200 miles away with likely overnight.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1st4rcq",
   "summary": "Young broke sports shooter wants a price range that people will actually pay.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1so1j6y",
   "summary": "Asks if on location portraits are worth charging for and at what price.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1snfdgw",
   "summary": "Teen photographer's aunt insists on paying for family photos; feels guilty charging family.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1sn5tm0",
   "summary": "Youth basketball client asked per game or per day; players have two games daily.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1skukev",
   "summary": "Friend saw show photos and wants to hire them for his own gig.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1s68rus",
   "summary": "New to weddings, asked for full day plus bridals where local average is about $3,000.",
   "votes": [
    [
     "A3"
    ],
    [
     "A3"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1rsqdjf",
   "summary": "Portrait photographer asked to shoot a 3-4 hour bar night in Kansas City.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1rpxwqv",
   "summary": "Two day low light tango festival, $355 gear rental, 200-300 edited photos in a week.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1rk9fr3",
   "summary": "Family photographed free at an event now wants paid maternity and newborn shoots.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1r9pjtu",
   "summary": "Free portfolio shoot pleased a restaurant owner who wants recurring paid sessions.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1r9gys6",
   "summary": "Repeat client wants split morning and afternoon coverage; hourly versus day rate, and suggesting better times.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1qsa091",
   "summary": "Event photographer quoting a 257 image distributor catalog over two on site days; worried about burnout.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "photography",
   "id": "1paale2",
   "summary": "Should wedding photographers charge other vendors to access gallery images.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "UGC",
   "id": "1ylqhgu",
   "summary": "Brand added raw footage, posting, ad use and whitelisting after agreeing $200; creator plans a $400 counter.",
   "votes": [
    [
     "A4",
     "A5",
     "B3",
     "C3"
    ],
    [
     "A4",
     "A5",
     "B3",
     "B4",
     "C3"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "UGC",
   "id": "1ykvw3b",
   "summary": "Four months into UGC, earned well, now setting per video and three-pack rates.",
   "votes": [
    [
     "A3"
    ],
    [
     "A3"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "UGC",
   "id": "1y3bxvj",
   "summary": "First brand deal with ad rights: one reel, one story, two months partnership ads.",
   "votes": [
    [
     "A2",
     "B3",
     "C2",
     "C3"
    ],
    [
     "A2",
     "B3",
     "C2",
     "C3"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "UGC",
   "id": "1x5ocxc",
   "summary": "First UGC deal with 60 days ad use; ChatGPT suggested a range and they cannot judge it.",
   "votes": [
    [
     "A2",
     "C2"
    ],
    [
     "A2",
     "C2"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "UGC",
   "id": "1w78uyo",
   "summary": "Brand wants to run a UGC video as a partnership ad for free, pitching affiliate upside.",
   "votes": [
    [
     "B3",
     "C3"
    ],
    []
   ]
  },
  {
   "stage": 2,
   "job": "UGC",
   "id": "1w6iovo",
   "summary": "Asks what creators charge for UGC ads made with AI tools.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "UGC",
   "id": "1rkzzu1",
   "summary": "Brand wants stills pulled from their video after the photographer missed shots.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "house cleaning",
   "id": "1xn5eeg",
   "summary": "Cleaner adding ongoing plant care for a client, unsure if an extra 42 dollars a week is too much",
   "votes": [
    [
     "B3"
    ],
    [
     "B3"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "house cleaning",
   "id": "1x5bz2d",
   "summary": "New cleaner pricing an eight hour clean of a five bedroom pet home with laundry",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "house cleaning",
   "id": "1ueejuw",
   "summary": "New cleaning business feels underpaid on deep cleans and asks job or hour and what counts as extra",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "house cleaning",
   "id": "1s4nxci",
   "summary": "Side job cleaning empty kitchen cabinets, windows and blinds, no cleaning business",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "house cleaning",
   "id": "1q6gpyt",
   "summary": "Cleaner pricing a weekly deep clean of a 3,000 to 3,500 sq ft house for a well off client",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "house cleaning",
   "id": "1otid2g",
   "summary": "Room by room list for a biweekly clean, unclear if cleaner or client",
   "votes": [
    [
     "A4"
    ],
    [
     "A4"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "house cleaning",
   "id": "1o602vz",
   "summary": "Stay at home mom considering a paid whole day clean of her mother cluttered house",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "lawn mowing",
   "id": "1wyr3mt",
   "summary": "Bidding first commercial mowing contract, half acre with 3,800 feet of edging every two weeks",
   "votes": [
    [
     "B4"
    ],
    [
     "B4"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "lawn mowing",
   "id": "1virt3a",
   "summary": "New lawn company doing overgrown move out yards for a property company, quarter acre each",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "lawn mowing",
   "id": "1tpfpbn",
   "summary": "One of first clients, mowing every seven to ten days, unsure of recurring price",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "lawn mowing",
   "id": "1t84ro0",
   "summary": "One off cut of 600 square meters of long grass with waste removal at 150 pounds",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "lawn mowing",
   "id": "1padpva",
   "summary": "Eighteen year old mowing a neighbor lawn that grew long, three and a half hours, wants going rate",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pressure washing",
   "id": "1wvar58",
   "summary": "Residential washer quoting first commercial job, 28,700 sq ft gas station 50 minutes away",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pressure washing",
   "id": "1woha72",
   "summary": "Pressure washer thinking 700 to 800 for a stucco house wash wants to avoid underselling",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pressure washing",
   "id": "1vk0naq",
   "summary": "Quoting house wash, patio surface clean, walkway and exterior windows on a 2,000 sq ft home",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pressure washing",
   "id": "1tddf0e",
   "summary": "Did free washes for reviews and now has first paying job 30 minutes away",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pressure washing",
   "id": "1t6l6ha",
   "summary": "High school student with a washing business offered to clean a school front and needs a quote",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pressure washing",
   "id": "1t3ni7o",
   "summary": "Sold a stucco soft wash at 1,400 and windows at 900 an hour plus drive away, fears too low",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pressure washing",
   "id": "1sgqdss",
   "summary": "Quoted 250 to 325 for restaurant grease cleanup, site worse than shown, wants 400 without hurting relationship",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pressure washing",
   "id": "1saoepk",
   "summary": "Asks fair price and a good deal price for a wash plus a strip of siding",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pressure washing",
   "id": "1rjh9sq",
   "summary": "Sixteen year old quoted 150 for a driveway and walkway wash",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "pressure washing",
   "id": "1of03hz",
   "summary": "New washers cleaned their church free for photos and want to know what it was worth",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "painting a house",
   "id": "1vy5epj",
   "summary": "Painter proposing 350 per room, 500 for big rooms and halls, plus two dollars a foot of trim",
   "votes": [
    [
     "C3"
    ],
    [
     "C3"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "painting a house",
   "id": "1vkv7g5",
   "summary": "Scope to replace rotted fascia and siding, scrape, and paint all exterior wood on house and garage",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "painting a house",
   "id": "1uxijr9",
   "summary": "Painter used to small jobs bids 9,500 labor and 14 days for drywall finish and interior repaint",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "painting a house",
   "id": "1ubejw3",
   "summary": "Painter pricing spray finish around a replaced door plus touch ups",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "painting a house",
   "id": "1u2mazk",
   "summary": "Experienced interior painter with repeat clients thinks day rate is too low",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "painting a house",
   "id": "1u2cj9b",
   "summary": "Subcontractor doing first solo exterior repaint in Alberta, found 3.50 per sq ft online",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "painting a house",
   "id": "1t4cfkh",
   "summary": "Ballpark to prime and paint walls, doors and trim in a 1,200 sq ft Toronto condo",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "painting a house",
   "id": "1t3uhhc",
   "summary": "Pricing a furnished 900 to 1,000 sq ft basement repaint with primer and repairs",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "painting a house",
   "id": "1t1b032",
   "summary": "Pricing a two bedroom glaze and sponge finish over walls, trim and doors in Boston",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "3D printing",
   "id": "1wucsyj",
   "summary": "Nephew's school wants a full size printed mascot; would tie up main printer two to three months.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "3D printing",
   "id": "1wfx6nl",
   "summary": "Designed and printed a pen holder for a friend at cost; friend will refer others, needs a real price.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "3D printing",
   "id": "1wdcft5",
   "summary": "Life size print for a friend: 151 print hours, 31 parts, known filament and power cost; needs labour rate.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "a loaf of sourdough",
   "id": "1v8i3j5",
   "summary": "Son's friends keep requesting bread; baker wants to recover ingredient costs without running a bakery.",
   "votes": [
    [],
    []
   ]
  },
  {
   "stage": 2,
   "job": "a loaf of sourdough",
   "id": "1sqqw1w",
   "summary": "Six months into sourdough, getting requests to buy; proposes loaf prices and fears underselling.",
   "votes": [
    [
     "A1"
    ],
    [
     "A1"
    ]
   ]
  },
  {
   "stage": 2,
   "job": "a loaf of sourdough",
   "id": "1r5x324",
   "summary": "Planning to sell sourdough under cottage food law; unsure whether to cost out loaves and confused by labeling.",
   "votes": [
    [],
    []
   ]
  }
 ]
}
