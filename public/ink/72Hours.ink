// STORM ALERT - Disaster Management Game
// ACT 1: THE NIGHT

// === VARIABLES ===
VAR temperature = -8

// Family composition (set by React FamilySetup overlay)
VAR family_size = 2
VAR elderly_relation = "Grandmother"
VAR has_elderly = true
VAR has_children = false
VAR children_count = 0

// Time tracking (in minutes from midnight, so 20:00 = 1200, 22:00 = 1320)
VAR current_time = 1200
VAR storm_time = 1320
VAR start_time = 1200
VAR in_preparation = false

// Preparation categories (0 = not done, 1 = basic, 2 = thorough)
VAR prep_water = 0
VAR prep_food = 0
VAR prep_heat = 0
VAR prep_light = 0
VAR prep_info = 0
VAR prep_medication = 0

// Set to true by the React WaterCalculation overlay so the Ink quiz is skipped
VAR water_quiz_done = false

// Set by the React PantryCheck overlay
VAR pantry_checked = false
VAR pantry_gaps_count = 0
VAR pantry_use_first_count = 0

// Set by the React HomeSetup overlay
VAR home_setup_done = false
VAR home_seal_count = 0
VAR home_has_exposed_pipes = false
VAR home_high_heat_loss = false
VAR home_has_stove = false
// Fixed dwelling facts from HomeSetup: building = apartment|detached|terraced|rural; heating = district|electric|wood_gas
VAR home_building = ""
VAR home_heating = ""

// Water containers filled
VAR water_target = 18
VAR water_collected = 0
VAR water_home_measured = 0
// The player skipped the real check and guessed the amount instead
VAR water_guessed = false
VAR water_bottles = false
VAR water_pots = false
VAR water_bathtub = false
// Bathtub: filling starts at no time cost. Started early, it fills on the
// game clock; once full, a tap icon in the top bar (React) asks the player to
// turn it off. It overflows only if the player saw that warning and then spent
// more time. Started with 10 min or less left, it is simply filled.
CONST TUB_FILL_MINUTES = 10
// Minutes between seeing the "tub is full" message and the overflow
CONST TUB_GRACE_MINUTES = 5
VAR tub_tap_on = false
VAR tub_full_at = 0
VAR water_tub_late = false
// Game time when the top-bar warning was first shown (-1 = not yet), set by React
VAR tub_warned_at = -1
VAR water_jerrycan = false

// Food items picked at grocery store
VAR food_canned = false
VAR food_dried = false
VAR food_crackers = false
VAR food_nuts = false
VAR food_energy_bars = false
VAR food_chocolate = false
VAR food_longlife_bread = false
VAR food_honey_jam = false
VAR food_frozen = false
VAR food_fresh_produce = false
VAR food_milk = false
VAR food_yogurt = false

// Shopping list
VAR shop_water = false
VAR shop_water_amount = 0
VAR shop_food = false
VAR shop_batteries = false
// What actually went into the basket (set by the store screen)
VAR bought_water = false
VAR bought_batteries = false
VAR bought_flashlight = false
VAR bought_powerbank = false
VAR bought_headlamp = false
VAR bought_lantern = false
VAR bought_matches = false
VAR bought_warm = false
VAR bought_meds = false
VAR bought_first_aid = false
VAR bought_good_food = false
VAR bought_cook_food = false
VAR shop_meds = false
VAR shop_warm = false
VAR shop_flashlight = false
VAR shop_powerbank = false
VAR shop_headlamp = false
VAR shop_lantern = false
VAR shop_matches = false
VAR shop_radio = false
VAR shop_visited = false
// Minutes the store trip took, set by the React store screen
VAR shop_minutes = 0

// Phone call outcome tracking
VAR call_outcome = ""
VAR dialed_number = ""
VAR heard_broadcast = false
VAR current_call_scenario = ""

// Ending tracking
VAR total_prep = 0
VAR ending_type = ""


// === STORY START ===
-> pen_and_paper

=== pen_and_paper ===
<span></span> # CLEAR # FAMILY_SETUP

<span style="font-size:5rem;display:block;text-align:center;margin-bottom:0.5rem">🗒️</span>

<span class="note-hint">Grab a <b>pen and paper</b>. You'll need to note things down.</span>

* [I'm ready]
    -> emergency_broadcast

=== emergency_broadcast ===
# CLEAR
# RADIO_BROADCAST
# NOTE_PROMPT: numbers
~ heard_broadcast = true

The broadcast switches to emergency information...

* [Continue]
     -> living_room


=== living_room ===

# CLEAR
# CLASS: fade-in-scene
# CLASS: room-lit
# BACKGROUND: ../Images/scenes/home-block.jpg

<i>[Your living room. Evening.]</i>

{
    - has_elderly && has_children:
        Your {elderly_relation} is asleep in their room. {children_count == 1: Your child is asleep too. | Your children are asleep too.}

        {elderly_relation}'s daily medicine is on the kitchen counter.
    - has_elderly:
        Your {elderly_relation} is asleep in their room.

        {elderly_relation}'s daily medicine is on the kitchen counter.
    - has_children:
        {children_count == 1: Your child is asleep. | Your children are asleep.}
    - family_size > 1:
        The flat is quiet. Everyone else is already asleep.
    - else:
        The flat is quiet. Just you tonight.
}

A text appears on your mobile...

* [Check text]
      -> check_text

=== check_text ===
#CLEAR
# SMS: Martin

You read the message...

* [Continue]
    -> check_time
=== check_time ===

# CLEAR

<span class="clock-display">🕗 20:00</span>

<span class="clock-subtitle">Storm arrives at 22:00. You have 2 hours.</span>

You realize time is limited. You'll need to prioritize what to prepare before the storm hits...

* [Start Preparation]
    -> preparation_intro

=== preparation_intro ===

# CLEAR
~ in_preparation = true

You have about 2 hours before the storm hits. What do you want to prepare?

-> preparation_hub

=== preparation_hub ===

# CLEAR

{
    - current_time >= storm_time:
        The wind is picking up. No more time to prepare.
        -> preparation_complete
}

{tub_tap_on and tub_warned_at >= 0 and current_time >= tub_warned_at + TUB_GRACE_MINUTES:
    -> tub_overflow
}

What do you want to prepare?

+ [💧 Water{prep_water: ✓}]
    -> category_water

+ [🍞 Food{prep_food: ✓}]
    -> category_food

+ [🔥 Heat{prep_heat: ✓}]
    -> category_heat

+ [🔦 Light{prep_light: ✓}]
    -> category_light

+ [📻 Information{prep_info: ✓}]
    -> category_info

+ [💊 Medication{prep_medication: ✓}]
    -> category_medication

+ [🛒 Go to Store]
    -> go_to_store

+ [I'm done preparing]
    -> preparation_complete


// ============================================
// WATER CATEGORY
// ============================================
=== category_water ===
# CLEAR

{water_quiz_done && prep_water == 0:
    -> water_containers_intro
}

You're in the kitchen, looking at the tap.

{
    - prep_water == 0:
        The water is still running now, but if the power goes out, the electric pump won't work. You should store some water.
    - prep_water == 1:
        You've collected some water, but maybe not enough.
    - else:
        You've filled plenty of containers. You should be good for days.
}

+ {prep_water == 0 && !water_quiz_done} [Figure out how much water you need]
    -> water_calculation

+ {prep_water > 0} [Fill more containers from tap]
    -> water_containers

+ [← Back]
    -> preparation_hub

// ============================================
// WATER CALCULATION QUIZ
// ============================================
=== water_calculation ===
# CLEAR

Before you start filling containers, you need to figure out how much water you'll need.

There are {family_size} {family_size == 1: person | people} in your household. The storm is expected to last up to 3 days.

Think about how much a person typically needs each day, then work out the total for everyone.

How much water should you aim for?

<span class="note-hint">🗒️ Write down your answer. You may need to refer to it later.</span>

+ [9 liters]
    -> water_calc_wrong_low

+ [12 liters]
    -> water_calc_wrong_low

+ [18 liters]
    -> water_calc_correct

+ [24 liters]
    -> water_calc_wrong_high

=== water_calc_wrong_low ===
# CLEAR

<b>Not quite.</b>

That's not enough to last {family_size} {family_size == 1: person | people} through 3 days.

The recommended amount is 3 liters per person per day, so 3L × {family_size} {family_size == 1: person | people} × 3 days = <b>{water_target} liters minimum.</b>

+ [Try again]
    -> water_calculation

=== water_calc_wrong_high ===
# CLEAR

<b>That's more than the minimum, not necessarily a bad thing.</b>

The minimum is 3L × {family_size} {family_size == 1: person | people} × 3 days = <b>{water_target} liters.</b>

Extra water is never a problem, but let's make sure you hit at least that.

+ [Continue]
    -> water_containers_intro

=== water_calc_correct ===
# CLEAR

<b>Correct!</b>

3L × {family_size} {family_size == 1: person | people} × 3 days = <b>{water_target} liters.</b>

That's the minimum for drinking. More is always better if you have the time.

+ [Continue]
    -> water_containers_intro

// ============================================
// WATER CONTAINERS
// ============================================
=== water_containers_intro ===
# CLEAR

{
    - water_guessed && water_home_measured > 0:
        You think you have about <b>{water_home_measured} litres</b> at home. That's a head start.
    - water_guessed:
        You don't think you have any water stored. You're starting from zero.
    - water_home_measured > 0:
        You counted <b>{water_home_measured} litres</b> already in your home. That's a head start.
    - else:
        You check every cupboard and shelf. Nothing. You're starting from zero.
}

+ [Start collecting more]
    -> water_containers

=== water_added_to_list ===
# CLEAR

~ shop_water_amount = water_target - water_collected
{shop_water_amount < 0:
    ~ shop_water_amount = 0
}

You make a mental note: <b>buy {shop_water_amount}L of bottled water at the store.</b>

You have {water_collected}L at home. The store can cover the rest.

+ [Continue]
    -> water_containers

=== water_containers ===
# CLEAR

{current_time >= storm_time:
    // Keep what was collected when the clock runs out here
    {
        - water_collected >= water_target:
            ~ prep_water = 2
        - water_collected > 0:
            ~ prep_water = MAX(prep_water, 1)
    }
    -> preparation_hub
}

{shop_water:
    ~ shop_water_amount = water_target - water_collected
    {shop_water_amount < 0:
        ~ shop_water_amount = 0
    }
}

<b>Water collected: {water_collected}L / {water_target}L target</b>

{water_home_measured > 0: ✓ Water found at home ({water_home_measured}L)}
{water_bottles: ✓ Bottles filled from tap (4L)}
{water_pots: ✓ Cooking pots (6L)}
{water_bathtub and not tub_tap_on: ✓ Bathtub full (non-drinking)}
{tub_tap_on and current_time < tub_full_at: ⏳ Bathtub filling, full at {clock(tub_full_at)}}
{not water_bathtub: <i>Tip: you also need non-drinking water. No bathtub? Fill a bucket or big pots.</i>}

+ {not water_bottles} [🚰 Fill empty bottles from the tap (4L, 5 min)]
    ~ water_bottles = true
    ~ water_collected = water_collected + 4
    ~ current_time = current_time + 5
    -> water_container_result_bottles

+ {not water_pots} [🍲 Fill cooking pots with lids (6L, 8 min)]
    ~ water_pots = true
    ~ water_collected = water_collected + 6
    ~ current_time = current_time + 8
    -> water_container_result_pots

+ {not shop_water} [🛒 Add bottled water to shopping list]
    ~ shop_water = true
    ~ shop_water_amount = water_target - water_collected
    {shop_water_amount < 0:
        ~ shop_water_amount = 0
    }
    -> water_added_to_list

+ {not water_bathtub} [🛁 Fill the bathtub]
    ~ water_bathtub = true
    {
        - storm_time - current_time <= TUB_FILL_MINUTES:
            ~ water_tub_late = true
        - else:
            ~ tub_tap_on = true
            ~ tub_full_at = current_time + TUB_FILL_MINUTES
    }
    -> water_container_result_bathtub

+ {tub_tap_on and current_time >= tub_full_at} [🚰 Turn off the tap]
    ~ tub_tap_on = false
    -> water_tub_off

+ [✓ Done collecting water]
    -> water_complete

=== water_container_result_bottles ===
# CLEAR

You gather empty bottles from around the kitchen and fill them from the tap.

<b>+4 liters</b>

Easy to carry and pour from, ideal for drinking water. Seal them tight to keep the water clean.

+ [Continue]
    -> water_containers

=== water_container_result_pots ===
# CLEAR

You fill the large cooking pots and cover them with lids.

<b>+6 liters</b>

Harder to pour from and takes up counter space, but a reliable way to store extra water in a pinch.

+ [Continue]
    -> water_containers

=== water_container_result_bathtub ===
# CLEAR

{water_tub_late:
    You turn on the tap and let the tub fill. Remember to turn it off when it's full.
- else:
    You turn on the tap. The tub fills by itself while you do other things. This water is not for drinking.
}

+ [Continue]
    -> water_containers

=== water_tub_off ===
# CLEAR

The tub is full. You turn off the tap.

+ [Continue]
    -> water_containers

=== tub_overflow ===
# CLEAR
~ tub_tap_on = false
~ current_time = current_time + 10

The tub overflowed. You spend 10 minutes cleaning up.

+ [Continue]
    -> preparation_hub

=== function clock(t) ===
~ temp m = t mod 60
~ return "{t / 60}:{m < 10:0}{m}"

=== water_complete ===
# CLEAR

{
    - water_collected >= water_target:
        ~ prep_water = 2
        <b>Well done!</b>

        You've collected {water_collected} liters of drinking water. That covers the {water_target}L needed for {family_size} {family_size == 1: person|people} over 3 days.

    - water_collected > 0 && shop_water:
        ~ prep_water = 1
        <b>You have {water_collected}L at home so far.</b>

        You've added bottled water to your shopping list. Visit the store to top up.

    - water_collected > 0:
        ~ prep_water = 1
        <b>You've collected {water_collected} liters.</b>

        That's less than the {water_target}L recommended, but it's something.

    - else:
        You didn't collect any water. That could be a problem...
}

<b>Remember:</b>
• 3 liters per person per day minimum
• Fill containers BEFORE the power goes out
• Bathtub water is not for drinking

+ [← Back to preparation]
    -> preparation_hub


// ============================================
// STORE TRIP
// ============================================
=== go_to_store ===
# CLEAR
# STORE_SHOPPING

~ shop_visited = true

You grab your coat and head to the nearby shop. The wind is already picking up.

The store is busy. Others had the same idea.

+ [Continue]
    -> grocery_checkout


// ============================================
// FOOD CATEGORY
// ============================================
=== category_food ===
# CLEAR

{current_time >= storm_time:
    -> preparation_hub
}

You think about food supplies.

{
    - prep_food == 0:
        If the power goes out, the fridge won't work and you can't cook. You need food that's ready to eat.
    - prep_food == 1:
        You've gathered some basics from the kitchen. It might last a day or two.
    - else:
        You've got proper emergency food supplies.
}

// Time is charged in React (GoCheck.jsx): real minutes spent away, capped at
// 10, or the full 10 if the player opts out and estimates instead.
+ {not pantry_checked && prep_food < 2} [🔍 Go check what's in the kitchen (up to 10 min)]
    ~ prep_food = MAX(prep_food, 1)
    -> food_kitchen_result

+ {not shop_food} [🛒 Add emergency food to shopping list]
    ~ shop_food = true
    -> food_added_to_list

+ [← Back]
    -> preparation_hub

=== food_kitchen_result ===
# CLEAR
<span></span> # PANTRY_CHECK

// A kitchen with no gaps is fully stocked (logic review C4)
{pantry_gaps_count == 0:
    ~ prep_food = 2
}

{pantry_use_first_count > 0:
    A few things in there won't survive the storm. Note them as eat-first.
}

{
    - pantry_gaps_count == 0:
        Your kitchen actually covers the basics. A trip to the store still wouldn't hurt.
    - pantry_gaps_count == 1:
        You spot <b>1 gap</b> to fill on the store run.
    - else:
        You spot <b>{pantry_gaps_count} gaps</b> to fill on the store run.
}

+ {pantry_gaps_count > 0 && not shop_food} [🛒 Add the missing items to shopping list]
    ~ shop_food = true
    -> food_added_to_list

+ {pantry_gaps_count == 0 && not shop_food} [🛒 Grab extra supplies from the store, just in case]
    ~ shop_food = true
    -> food_added_to_list

+ [✓ Done with food, back to preparation]
    -> preparation_hub

=== food_added_to_list ===
# CLEAR

You add <b>emergency food</b> to your shopping list.

You'll pick the right items at the store: things that don't need refrigeration or cooking.

+ [← Back to preparation]
    -> preparation_hub

=== grocery_checkout ===
# CLEAR

// The receipt (what was bought, notes, what is still missing) is drawn by ShopReceipt.jsx
You pay and hurry home with your supplies. # SHOP_RECEIPT

+ [← Back to preparation]
    -> preparation_hub


// ============================================
// HEAT CATEGORY
// ============================================
VAR heat_sealed = false
VAR heat_one_room = false
VAR heat_stove = false
VAR heat_pipes = false
VAR heat_clothing = false

=== category_heat ===
# CLEAR
{not home_setup_done:
    <span></span> # HOME_SETUP
}

// Fewer taps (C4): a revisit goes straight to the task list
{heat_hub: -> heat_hub}

{
    - not heat_hub:
        You think ahead. When the power goes out, {home_heating == "electric": your electric heating dies completely|{home_heating == "wood_gas": the house cools unless you keep the stove fed|the district heating pump stops and the radiators go cold}}. It's {temperature}°C outside.

        What's the most important thing to do FIRST?

        + [Seal the house: close windows, ventilation, block drafts]
            -> heat_quiz_right

        + [Turn the heating up as high as possible now]
            -> heat_quiz_partly

        + [Open windows to let fresh air circulate]
            -> heat_quiz_wrong

    - else:
        You've been preparing the house for the cold.
}

+ [← Back]
    -> preparation_hub

=== heat_quiz_right ===
# CLEAR

<b>Correct!</b>

When heating fails, your first priority is to stop heat from escaping. Close ventilation, seal windows, block drafts under doors.

Now let's prepare the house.

+ [Continue]
    -> heat_hub

=== heat_quiz_partly ===
# CLEAR

<b>Partly right.</b>

Warming the home while you still have power gives you a head start. But the warmth only lasts if it stays in. The first priority is to <b>seal the house</b>: close ventilation, shut windows, block drafts.

+ [Continue]
    -> heat_hub

=== heat_quiz_wrong ===
# CLEAR

<b>Not quite.</b>

Open windows let the warm air out. The first priority is to <b>seal the house</b>: close ventilation, shut windows, block drafts. Keep the warm air IN.

+ [Continue]
    -> heat_hub

=== heat_hub ===
# CLEAR
# HEAT_HUB

// Same bar with or without a stove; pipes protect the house, not the people, so they are an extra (logic review D2)
{heat_sealed || heat_one_room || heat_stove || heat_clothing:
    ~ prep_heat = MAX(prep_heat, 1)
}
{heat_sealed && heat_one_room && heat_clothing && (heat_stove || not home_has_stove):
    ~ prep_heat = 2
}

{current_time >= storm_time:
    -> preparation_hub
}

<b>Heat preparation:</b>
{heat_sealed: ✓ Windows & ventilation sealed}
{heat_one_room: ✓ Warm room set up}
{heat_stove: ✓ Wood stove ready}
{heat_pipes: ✓ Pipes insulated}
{heat_clothing: ✓ Warm clothes gathered}

What do you want to do?

+ {not heat_sealed} [🪟 Seal windows & ventilation (3 min)]
    ~ heat_sealed = true
    ~ current_time = current_time + 3
    -> heat_result_sealed

+ {not heat_one_room && has_elderly} [🚶 Move {elderly_relation} to living room (3 min)]
    ~ heat_one_room = true
    ~ current_time = current_time + 3
    -> heat_result_one_room

+ {not heat_one_room && not has_elderly} [🛋️ Set up warm room (3 min)]
    ~ heat_one_room = true
    ~ current_time = current_time + 3
    -> heat_result_one_room

+ {not heat_stove && home_has_stove} [🪵 Prepare wood stove & bring firewood (10 min)]
    ~ heat_stove = true
    ~ current_time = current_time + 10
    -> heat_result_stove

+ {not heat_pipes} [🔧 Insulate water pipes (3 min)]
    ~ heat_pipes = true
    ~ current_time = current_time + 3
    -> heat_result_pipes

+ {not heat_clothing} [🧥 Gather warm clothes & blankets (3 min)]
    ~ heat_clothing = true
    ~ current_time = current_time + 3
    -> heat_result_clothing

+ {not shop_warm} [🛒 Add blankets & warm supplies to shopping list]
    ~ shop_warm = true
    -> heat_added_to_list

+ [✓ Done with heat]
    -> heat_complete

+ [← Back to preparation]
    -> preparation_hub

=== heat_added_to_list ===
# CLEAR

You add <b>extra blankets and warm supplies</b> to your shopping list. More layers mean more trapped heat when the warmth has to last.

+ [← Back to heat]
    -> heat_hub

=== heat_result_sealed ===
# CLEAR

You switch off the forced ventilation, shut every window, and stuff towels along drafty gaps under doors.

<b>Every sealed gap keeps precious warmth inside.</b>

+ [Continue]
    -> heat_hub

=== heat_result_one_room ===
# CLEAR

{has_elderly:
    You set up a comfortable spot for {elderly_relation} in the living room: pillows, their blanket, medication nearby. You close the doors to all other rooms.
- else:
    You set up the living room as the warm room. Close the doors to all other rooms to concentrate heat.
}

<b>One room is easier to heat, and every person gives off body heat. Staying together helps.</b>

+ [Continue]
    -> heat_hub

=== heat_result_stove ===
# CLEAR

{home_has_stove:
    You check the flue. It opens. You clear old ash and haul armloads of firewood from the shed. The stove is ready to light at a moment's notice.

    <b>Always check the flue before lighting. Never leave a fire unattended. Keep a fire blanket nearby.</b>
- else:
    You don't have a wood stove here, but you read through the basics: check the flue is clear and opens, sweep out old ash, keep dry firewood close by, never leave a fire unattended, and keep a fire blanket nearby.

    <b>A wood stove or fireplace is one of the best things to have in a long outage, worth knowing the basics for anywhere you might stay that has one.</b>
}

+ [Continue]
    -> heat_hub

=== heat_result_pipes ===
# CLEAR

{home_has_exposed_pipes:
    You wrap the exposed pipes in the basement and along the outside wall with old towels and rags. Not perfect insulation, but it could prevent a burst pipe.

    <b>A burst pipe in a frozen house is a disaster on top of a disaster. A slow drip from taps also helps: moving water freezes slower.</b>
- else:
    Your pipes run inside heated walls, so the house already protects them. You walk through what you'd do if they didn't: wrap them in old towels and rags, leave a slow drip from the taps so the water keeps moving.

    <b>Good to know for relatives' homes, summer cottages, or any place with exposed plumbing. A wrapped pipe is far less likely to crack.</b>
}

+ [Continue]
    -> heat_hub

=== heat_result_clothing ===
# CLEAR

{has_elderly:
    You dig out wool sweaters, thermal socks, {elderly_relation}'s thick quilts. Warm clothes for everyone, ready to go.
- else:
    You dig out wool sweaters, thermal socks, thick quilts. Warm clothes ready to go.
}

<b>Layer up: thermal base, wool/fleece middle, windproof outer. Don't forget hat, gloves, and thick socks.</b>

+ [Continue]
    -> heat_hub

=== heat_complete ===
# CLEAR

{
    - heat_sealed && heat_one_room && heat_clothing && (heat_stove || not home_has_stove):
        ~ prep_heat = 2
        <b>Fully prepared!</b>

        The house is sealed, {has_elderly: {elderly_relation} is in the warm room|the warm room is ready}{home_has_stove:, the stove is ready}{heat_pipes:, pipes are insulated} and warm clothes are laid out.

    - heat_sealed || heat_one_room || heat_stove || heat_clothing:
        ~ prep_heat = MAX(prep_heat, 1)
        <b>Basic preparation done.</b>

        {heat_stove: The stove is ready. Now make one room warm, seal the windows and lay out warm clothes too.|You've taken some steps, but there's more you could do to stay safe.}
    - else:
        <b>Nothing done yet.</b>

        {heat_pipes: The pipes are safe, but the people still need a warm room.|You looked around, but the house isn't ready for the cold.}
}

+ [← Back to preparation]
    -> preparation_hub


// ============================================
// LIGHT CATEGORY
// ============================================
VAR light_flashlight = false
VAR light_batteries = false
VAR light_batteries_none = false
VAR light_candles = false
VAR light_headlamp = false
VAR light_lantern = false
VAR light_powerbank = false
VAR light_rationing = false

// Set by the React LightAudit overlay
VAR light_audit_done = false
VAR owns_flashlight = false
VAR owns_headlamp = false
VAR owns_lantern = false
VAR owns_candles = false
VAR owns_matches = false
VAR owns_powerbank = false

// Where the flashlight is kept: -1 undecided, 0 nowhere/drawer, 1 hallway, 2 bedside
VAR flashlight_spot = -1
// Best spot of a set-out headlamp or lantern, same scale (logic review D3)
VAR backup_spot = -1
// The spot just chosen, and whether it was for the headlamp / lantern
VAR last_spot = -1
VAR placing_backup = false
// Crisis-night dark search (React FlashlightSearch overlay)
VAR flashlight_search_done = false
VAR search_seconds = 0
VAR search_found = false
VAR search_known_spot = false
// True when the night was spent using the phone as the only light: drains it for the crisis call
VAR phone_drained = false
VAR phone_battery = 23
VAR phone_low = false

=== category_light ===
# CLEAR
{not light_audit_done:
    <span></span> # LIGHT_AUDIT
}

// Fewer taps (C4): a revisit goes straight to the task list
{light_hub: -> light_hub}

{
    - not light_hub:
        The power could go out any moment once the storm hits. You'll be in complete darkness.

        What's the safest thing to reach for first when the lights go out?

        + [Your phone flashlight]
            -> light_quiz_phone

        + [A candle]
            -> light_quiz_candle

        + [A flashlight kept in a known spot]
            -> light_quiz_right

    - else:
        You've prepared your light sources.
}

+ [← Back]
    -> preparation_hub

=== light_quiz_phone ===
# CLEAR

<b>Not ideal.</b>

Your phone flashlight works, but it drains the battery fast, and you'll need that battery for emergency calls. Save your phone for communication.

<i>Better approach: Keep a dedicated flashlight in a spot everyone knows.</i>

+ [Continue]
    -> light_hub

=== light_quiz_candle ===
# CLEAR

<b>Risky.</b>

Stumbling around in the dark looking for a candle and matches is a fire hazard. An open flame in a dark, unfamiliar situation can lead to accidents.

<i>Better approach: Reach for a flashlight first. Use candles only as backup, and never leave them unattended.</i>

+ [Continue]
    -> light_hub

=== light_quiz_right ===
# CLEAR

<b>Correct!</b>

A flashlight is safe, instant, and doesn't drain your phone. Keep it somewhere everyone in the house knows, so you can find it in the dark.

+ [Continue]
    -> light_hub

=== light_hub ===
# CLEAR
# LIGHT_HUB

{light_flashlight || light_batteries || light_headlamp || light_lantern || light_candles || light_powerbank || light_rationing:
    ~ prep_light = MAX(prep_light, 1)
}
{light_flashlight && light_batteries:
    ~ prep_light = 2
}

{current_time >= storm_time:
    -> preparation_hub
}

<b>Light preparation:</b>
{light_flashlight: ✓ Flashlight sorted}
{light_batteries: ✓ Fresh batteries}
{light_headlamp: ✓ Hands-free light ready}
{light_lantern: ✓ Area light ready}
{light_candles: ✓ Candles ready (backup)}
{light_powerbank: ✓ Power bank charged}
{light_rationing: ✓ Plan to make it last}

What do you want to do?

// FLASHLIGHT. Own it: find & position it; don't: add to shopping list
// Time charged in React via the GO_CHECK tag below: real minutes, capped at 3.
+ {not light_flashlight && owns_flashlight} [🔦 Go find & check the flashlight (up to 3 min)]
    -> light_result_flashlight

+ {not light_flashlight && not owns_flashlight && not shop_flashlight} [🛒 Add a flashlight to shopping list]
    ~ shop_flashlight = true
    -> light_shop_flashlight

// A bought light needs a home too (logic review D4)
+ {light_flashlight && flashlight_spot == -1} [📍 Decide where the flashlight lives]
    ~ placing_backup = false
    -> light_place

+ {(light_headlamp || light_lantern) && backup_spot == -1} [📍 Decide where the headlamp / lantern lives]
    ~ placing_backup = true
    -> light_place

// BATTERIES: only relevant once you have a flashlight to power
+ {light_flashlight && not light_batteries && not light_batteries_none && not shop_batteries} [🔋 Search for spare batteries at home (up to 3 min)]
    -> light_result_search_batteries

+ {light_flashlight && not light_batteries && not shop_batteries} [🛒 Add batteries to shopping list]
    ~ shop_batteries = true
    -> light_result_shop_batteries

// HEADLAMP
+ {not light_headlamp && owns_headlamp} [💡 Set out a hands-free light (3 min)]
    ~ light_headlamp = true
    ~ current_time = current_time + 3
    -> light_result_headlamp

+ {not light_headlamp && not owns_headlamp && not shop_headlamp} [🛒 Add a headlamp to shopping list]
    ~ shop_headlamp = true
    -> light_shop_headlamp

// LANTERN
+ {not light_lantern && owns_lantern} [🏮 Set up an area light (3 min)]
    ~ light_lantern = true
    ~ current_time = current_time + 3
    -> light_result_lantern

+ {not light_lantern && not owns_lantern && not shop_lantern} [🛒 Add a lantern to shopping list]
    ~ shop_lantern = true
    -> light_shop_lantern

// CANDLES (backup): set out if you have them; add matches if they'd be useless without
+ {not light_candles && owns_candles} [🕯️ Set out your candles (3 min)]
    ~ light_candles = true
    ~ current_time = current_time + 3
    -> light_result_candles

+ {owns_candles && not owns_matches && not shop_matches} [🛒 Add matches/lighter to shopping list]
    ~ shop_matches = true
    -> light_shop_matches

// POWER BANK: charge the one you own, or add one to the list
+ {not light_powerbank && owns_powerbank} [🔌 Charge a power bank for your phone (2 min)]
    ~ light_powerbank = true
    // Charging the power bank also charges every device (see its text): Information won't ask again
    ~ info_phone_charged = true
    ~ current_time = current_time + 2
    -> light_result_powerbank

+ {not owns_powerbank && not shop_powerbank} [🛒 Add a power bank to shopping list]
    ~ shop_powerbank = true
    -> light_shop_powerbank

+ {not light_rationing} [🔆 Plan how to make your light last (2 min)]
    ~ light_rationing = true
    ~ current_time = current_time + 2
    -> light_result_rationing

+ [✓ Done with light]
    -> light_complete

+ [← Back to preparation]
    -> preparation_hub

=== light_shop_flashlight ===
# CLEAR
You add a <b>dedicated flashlight</b> to your shopping list, the single most important light to own, one per person if you can.
+ [← Back to light]
    -> light_hub

=== light_shop_headlamp ===
# CLEAR
You add a <b>headlamp</b> to your shopping list: hands-free light for cooking, first aid, or carrying a child in the dark.
+ [← Back to light]
    -> light_hub

=== light_shop_lantern ===
# CLEAR
You add a <b>lantern</b> to your shopping list. One area light fills a whole room so the family can stay together.
+ [← Back to light]
    -> light_hub

=== light_shop_matches ===
# CLEAR
You add <b>matches or a lighter</b> to your shopping list. Without them those candles are just wax.
+ [← Back to light]
    -> light_hub

=== light_shop_powerbank ===
# CLEAR
You add a <b>power bank</b> to your shopping list. A charged one keeps the phone you need for alerts and calls alive for days.
+ [← Back to light]
    -> light_hub

=== light_result_flashlight ===
# CLEAR
<span></span> # GO_CHECK: flashlight

You go and look for the flashlight. Did you find it, and does it work?

+ [It works, the beam is bright]
    ~ light_flashlight = true
    ~ light_batteries = true
    -> light_flashlight_found
+ [It works, but the beam is weak]
    ~ light_flashlight = true
    -> light_flashlight_found
+ [I can't find it]
    ~ owns_flashlight = false
    -> light_flashlight_missing

=== light_flashlight_found ===
# CLEAR
{light_batteries:
    <b>The beam is bright and strong.</b> Batteries still run down in storage, so test it now and then.
- else:
    <b>The batteries are low.</b> It'll work for a while, but won't last the night. You need fresh batteries.
}

~ placing_backup = false
-> light_place

// Where a light lives: flashlight, or a headlamp / lantern (logic review D3, D4)
=== light_place ===
Now decide where it lives, so you can find it the moment the lights go out.

+ [🛏️ On the bedside table, within reach of bed]
    ~ last_spot = 2
    -> light_spot_set
+ [🚪 By the front door / in the hallway]
    ~ last_spot = 1
    -> light_spot_set
+ [🗄️ Just toss it back in the junk drawer]
    ~ last_spot = 0
    -> light_spot_set

=== light_spot_set ===
{placing_backup:
    ~ backup_spot = MAX(backup_spot, last_spot)
- else:
    ~ flashlight_spot = last_spot
}
-> light_spot_result

=== light_flashlight_missing ===
# CLEAR
A flashlight you can't find in daylight won't turn up in the dark. Put one on the shopping list.

+ [← Back to light]
    -> light_hub

=== light_spot_result ===
# CLEAR

{
    - last_spot == 2:
        You set it on the bedside table. If the power dies at night, your hand finds it before your feet hit the floor.

        <b>Best spot of all: a light you can reach without standing up in the dark is the one that prevents falls.</b>
    - last_spot == 1:
        You leave it on the hallway shelf by the door, where the whole household passes and everyone can find it.

        <b>A shared, known spot beats a hidden one. Even better if you keep a second light by the bed.</b>
    - else:
        You drop it back in the junk drawer with the tape and old cables.

        <b>Out of sight, out of mind. In a real blackout you'd be digging through clutter in the pitch dark. Pick one spot everyone knows.</b>
}

+ [Continue]
    -> light_hub

=== light_result_search_batteries ===
# CLEAR
<span></span> # GO_CHECK: light_batteries

Did you find unused batteries that fit your flashlight?

+ [Yes, I found some]
    ~ light_batteries = true
    -> light_batteries_found
+ [No, none that fit]
    ~ light_batteries_none = true
    -> light_batteries_missing

=== light_batteries_found ===
# CLEAR
You swap them in and the beam is bright and strong.

<b>Battery sense: know which sizes your devices use (most lights are AA or AAA), keep a spare pack of each, and rotate old stock so it's never flat when you need it.</b>

+ [Continue]
    -> light_hub

=== light_batteries_missing ===
# CLEAR
No spares at home. Put batteries on the shopping list, so the flashlight lasts the night.

+ [Continue]
    -> light_hub

=== light_result_shop_batteries ===
# CLEAR

You add <b>batteries</b> to your shopping list, the right sizes for your flashlight and any other devices.

<b>Buy a spare pack of each size your devices use, and check the dates so you're not storing batteries that are already half-dead.</b>

+ [Continue]
    -> light_hub

=== light_result_headlamp ===
# CLEAR

{owns_headlamp:
    You dig out the headlamp and check that it works.
- else:
    You don't have a headlamp yet, but you note it down. Even a cheap one is worth it.
}

<b>A headlamp keeps both hands free, for cooking, first aid, fixing things, or carrying a child in the dark. Once you own one, it's usually the first light you'll reach for.</b>

{owns_headlamp:
    ~ placing_backup = true
    -> light_place
}

+ [Continue]
    -> light_hub

=== light_result_lantern ===
# CLEAR

{owns_lantern:
    You check that the lantern works. It can light a whole room.
- else:
    You don't have a lantern, but you note how useful one would be. In a pinch, standing a flashlight in a glass of water or aiming it at a white ceiling throws a softer, room-wide glow.
}

<b>Two kinds of light do two jobs: a flashlight or headlamp is a spot beam for moving and tasks; a lantern is area light that fills a room so the whole family can sit together. Aim to have both.</b>

{owns_lantern:
    ~ placing_backup = true
    -> light_place
}

+ [Continue]
    -> light_hub

=== light_result_candles ===
# CLEAR

You gather candles from around the house{owns_matches: and find a box of matches in the kitchen drawer|, but there are no matches or lighter in the house}. You set them on stable, clear surfaces in the living room and kitchen.

<b>Candles are backup light, not your main plan: open flame is a leading cause of fires during power cuts. Never leave one burning unattended or near curtains, paper, or where a child or pet could knock it over, and blow them all out before sleep.</b>

+ [Continue]
    -> light_hub

=== light_result_powerbank ===
# CLEAR

You top up the power bank to full and set it by the door with a charging cable. While you're at it, you charge every other device to 100%: the power's still on for now.

<b>Your phone is your lifeline for alerts and emergency calls. A charged power bank can keep it alive for days. Charge everything before the storm hits.</b>

+ [Continue]
    -> light_hub

=== light_result_rationing ===
# CLEAR
# NOTE_PROMPT: home

You think past tonight: the power could be out for three days, not three hours.

You make a plan: use the <b>lowest brightness</b> that's enough, light <b>only the room you're in</b>, and switch off the moment you leave. The battery-hungry jobs (cooking, fetching water, tidying) you'll do <b>while there's still daylight</b>, saving your lights for the dark.

<b>A light source is only as good as how long it lasts. Rationing can turn one night of power into three.</b>

For backup that never runs flat, you note two options: your <b>car can charge phones</b> through its USB port, and a <b>hand-crank or solar light</b> needs no batteries at all. And you keep a light in more than one place: bedroom, kitchen, and by an exit.

+ [Continue]
    -> light_hub

=== light_complete ===
# CLEAR

{
    - light_flashlight && light_batteries && (light_headlamp || light_lantern) && light_powerbank && light_rationing:
        ~ prep_light = 2
        <b>Fully prepared!</b>

        A flashlight with fresh batteries, a hands-free or area light, a charged power bank, and a plan to make it all last three nights. You won't be caught in the dark.

    - light_flashlight && light_batteries && (light_headlamp || light_lantern) && light_powerbank:
        ~ prep_light = 2
        <b>Well prepared!</b>

        A flashlight with fresh batteries, a hands-free or area light ready, and a charged power bank for your phone. One thing left to think about: how to make it all last three nights, not three hours.

    - light_flashlight && light_batteries:
        ~ prep_light = 2
        <b>Good preparation.</b>

        A working flashlight with power is the core of it. A headlamp, a lantern, and a charged power bank would round things out.

    - light_flashlight:
        <b>Basic preparation.</b>

        You have a flashlight, but {not light_batteries: the batteries are weak. Sort that before the storm.}{light_batteries: it could use some backup light too.}

    - else:
        <b>You haven't sorted a light source yet.</b>

        Without reliable light, moving around the house at night will be dangerous.
}

+ [← Back to preparation]
    -> preparation_hub


// ============================================
// INFORMATION CATEGORY
// ============================================
VAR info_radio = false
VAR info_no_radio = false
VAR info_batteries_none = false
VAR info_radio_batteries = false
VAR info_phone_charged = false
VAR info_contact_plan = false
// Set by the React RumorSort overlay
VAR info_drill_done = false
VAR info_drill_score = 0

=== category_info ===
# CLEAR
{not info_drill_done:
    -> info_drill
}

// Fewer taps (C4): a revisit goes straight to the task list
{info_quiz_social || info_quiz_right || info_quiz_call: -> info_hub}

{
    - not (info_quiz_social || info_quiz_right || info_quiz_call):
        When the power goes out, you lose Wi-Fi, TV, and eventually phone signal. How will you stay informed?

        Your phone battery is at 70%. The power could go out any time. What's the best way to get updates during the storm?

        + [Keep checking social media on your phone]
            -> info_quiz_social

        + [Turn on a battery-powered radio]
            -> info_quiz_right

        + [Call a friend to ask what's happening]
            -> info_quiz_call

    - else:
        You've set up your communication plan.
}

+ [← Back]
    -> preparation_hub

=== info_quiz_social ===
# CLEAR

<b>Bad idea.</b>

Scrolling social media drains your phone battery fast. And once the mobile network goes down, you'll have no internet at all. You need that battery for emergency calls.

<i>Better approach: A battery-powered radio doesn't need internet or phone signal. It receives emergency broadcasts directly.</i>

+ [Continue]
    -> info_hub

=== info_quiz_right ===
# CLEAR

<b>Correct!</b>

A battery-powered radio works without internet, phone signal, or electricity. It's your lifeline for official emergency updates and instructions.

+ [Continue]
    -> info_hub

=== info_quiz_call ===
# CLEAR

<b>Not ideal.</b>

Phone calls drain battery, and your friend probably knows as much as you do. In a crisis, save your phone battery for emergency calls: 112, 1220, 1247.

<i>Better approach: Use a battery-powered radio for updates. Save your phone for when you really need it.</i>

+ [Continue]
    -> info_hub

=== info_hub ===
# CLEAR

// Half needs one real task; the rumour drill teaches only (logic review D5)
{info_radio || info_phone_charged:
    ~ prep_info = MAX(prep_info, 1)
}
{info_radio && info_radio_batteries && info_phone_charged:
    ~ prep_info = 2
}

{current_time >= storm_time:
    -> preparation_hub
}

{info_radio: ✓ Radio found}
{info_radio_batteries: ✓ Radio batteries}
{info_phone_charged: ✓ Phone charged & ready}
{info_drill_done: ✓ Practised spotting rumors}
{info_contact_plan: ✓ Contact plan agreed}

// Time charged in React via the GO_CHECK tag below: real minutes, capped at 3.
+ {not info_radio && not info_no_radio} [📻 Go find the battery radio (up to 3 min)]
    -> info_result_radio

+ {info_no_radio && not shop_radio} [🛒 Add a radio to shopping list]
    ~ shop_radio = true
    -> info_result_shop_radio

+ {info_radio && not info_radio_batteries && not info_batteries_none && not shop_batteries} [🔋 Search for spare batteries (up to 3 min)]
    -> info_result_search_batteries

+ {info_radio && not info_radio_batteries && not shop_batteries} [🛒 Add batteries to shopping list]
    ~ shop_batteries = true
    -> info_result_shop_batteries

+ {not info_phone_charged} [📱 Charge phone & set up power saving (2 min)]
    ~ info_phone_charged = true
    ~ current_time = current_time + 2
    -> info_result_phone

+ {not info_contact_plan} [📋 Agree how to reach each other (2 min)]
    ~ info_contact_plan = true
    ~ current_time = current_time + 2
    -> info_result_contact_plan

+ [✓ Done with information]
    -> info_complete

+ [← Back to preparation]
    -> preparation_hub

=== info_drill ===
# CLEAR
<span></span> # RUMOR_SORT
-> info_drill_result

=== info_drill_result ===
# CLEAR

{
    - info_drill_score >= 5:
        <b>Sharp eye.</b> You sorted the official alerts from the panic with barely a slip.
    - info_drill_score >= 3:
        <b>Not bad.</b> You caught most of the rumors. A couple slipped past.
    - else:
        <b>Tricky, isn't it?</b> Several rumors got past you. In a real crisis that's how panic spreads.
}

The rule that holds up: <b>trust official sources, verify anything unconfirmed before you act, and never forward what you can't stand behind.</b> A calm head is part of being prepared.

+ [Continue]
    -> category_info

=== info_result_radio ===
# CLEAR
<span></span> # GO_CHECK: radio

Did you find a radio that works without mains power (batteries or a hand crank)?

+ [Yes, and it picks up a station clearly]
    ~ info_radio = true
    ~ info_radio_batteries = true
    -> info_radio_found
+ [Yes, but the sound is weak]
    ~ info_radio = true
    -> info_radio_found
+ [No, I don't have one]
    ~ info_no_radio = true
    -> info_radio_missing

=== info_radio_found ===
# CLEAR
{info_radio_batteries:
    <b>Clear signal. The radio is ready to go.</b>
- else:
    <b>The batteries are low. It might last a few hours at most.</b>
}

A radio is your lifeline when the internet and mobile network go down. In Estonia, official emergency information goes out over <b>Vikerraadio</b>, alongside <b>EE-ALARM</b> alerts to your phone and updates on <b>kriis.ee</b>, worth knowing where to turn before you need it.

+ [Continue]
    -> info_hub

=== info_radio_missing ===
# CLEAR
No radio at home. Put one that runs on batteries or a hand crank on the shopping list.

A radio is your lifeline when the internet and mobile network go down. In Estonia, official emergency information goes out over <b>Vikerraadio</b>, alongside <b>EE-ALARM</b> alerts to your phone and updates on <b>kriis.ee</b>, worth knowing where to turn before you need it.

+ [Continue]
    -> info_hub

=== info_result_shop_radio ===
# CLEAR
You add a <b>radio</b> to your shopping list. A hand-crank one needs no batteries at all.

+ [Continue]
    -> info_hub

=== info_result_search_batteries ===
# CLEAR
<span></span> # GO_CHECK: radio_batteries

Did you find spare batteries that fit the radio?

+ [Yes, I found some]
    ~ info_radio_batteries = true
    -> info_batteries_found
+ [No, none that fit]
    ~ info_batteries_none = true
    -> info_batteries_missing

=== info_batteries_found ===
# CLEAR
You swap them in and test it.

<b>Clear signal. The radio is ready to go.</b>

+ [Continue]
    -> info_hub

=== info_batteries_missing ===
# CLEAR
No spares that fit. Put batteries on the shopping list, so the radio lasts through the outage.

+ [Continue]
    -> info_hub

=== info_result_shop_batteries ===
# CLEAR

You add <b>batteries</b> to your shopping list. Fresh ones from the store will cover both the flashlight and radio.

+ [Continue]
    -> info_hub

=== info_result_phone ===
# CLEAR

You plug your phone in to charge while the power is still on.

While it charges, you switch on power saving mode and turn off background apps.

<b>Tips for a crisis:</b>
• Turn off Wi-Fi, Bluetooth, and location when not needed
• Lower screen brightness
• Only use your phone for emergency calls
• Remember, you wrote down the emergency numbers, right? If your phone dies, that paper is your backup.

+ [Continue]
    -> info_hub

=== info_result_contact_plan ===
# CLEAR

You take two minutes to agree how you'll stay in touch if the storm separates you or the network jams.

<b>Your plan:</b>
• <b>Text, don't call</b>: short messages get through when congested networks block voice calls, and they sip far less battery.
• Pick <b>one out-of-area contact</b> everyone messages to relay news (often easier to reach than each other).
• Agree a simple <b>meeting point</b>, and who checks on whom.

Exactly who's on the list is up to your household. The point is that everyone knows the plan before they need it.

+ [Continue]
    -> info_hub

=== info_complete ===
# CLEAR

{
    - info_radio && info_radio_batteries && info_phone_charged && info_drill_done:
        ~ prep_info = 2
        <b>Fully prepared!</b>

        Radio ready with batteries, phone charged and in power-save mode, and a clear head for telling real alerts from rumors. You'll stay informed no matter what.

    - info_radio && info_radio_batteries && info_phone_charged:
        ~ prep_info = 2
        <b>Well prepared.</b>

        Radio ready, phone charged. {info_drill_done: | One thing left: practise telling official alerts from the rumors that fly in a crisis.}

    - info_radio:
        <b>Basic preparation.</b>

        You have the radio, but {info_radio_batteries == false: the batteries are weak. It might not last.}{info_radio_batteries: you could also charge your phone while there's still power.}

    - else:
        <b>No radio found.</b>

        Without a radio, you'll be relying entirely on your phone, and that battery won't last forever.
}

+ [← Back to preparation]
    -> preparation_hub


// ============================================
// MEDICATION CATEGORY
// ============================================

VAR med_pills_counted = false
VAR med_organized = false
VAR med_first_aid = false
VAR med_fridge = false
VAR med_card = false
// Set by the React CabinetCheck overlay
VAR med_cabinet_done = false
VAR med_cabinet_score = 0
VAR med_cabinet_total = 0

=== category_medication ===
# CLEAR
{not med_cabinet_done:
    -> med_cabinet
}

// Fewer taps (C4): a revisit goes straight to the task list
{med_quiz_pain || med_quiz_right || med_quiz_firstaid: -> medication_hub}

{
    - not (med_quiz_pain || med_quiz_right || med_quiz_firstaid):
        {
            - has_elderly:
                {elderly_relation} takes medicine every day. If pharmacies close, they can't get more.
            - has_children:
                {children_count == 1: Your child may need | Your children may need} fever reducers or prescription medication.
            - else:
                Check your personal medication supply and first-aid kit.
        }

        In a crisis, pharmacies may be closed for days. Which is most critical to keep well-stocked?

        + [Pain medication]
            -> med_quiz_pain

        + [Prescription medicine]
            -> med_quiz_right

        + [First-aid kit]
            -> med_quiz_firstaid

    - else:
        {has_elderly:
            You've started preparing {elderly_relation}'s medication.
        - else:
            You've started preparing your medication supplies.
        }
}

+ [← Back]
    -> preparation_hub

=== med_cabinet ===
# CLEAR
<span></span> # MED_CABINET
-> med_cabinet_result

=== med_cabinet_result ===
# CLEAR
# NOTE_PROMPT: meds

~ med_pills_counted = true
~ med_first_aid = true

{
    - med_cabinet_score >= med_cabinet_total:
        <b>Sharp eye.</b> You spotted the expired boxes and the low stock without trouble.
    - med_cabinet_score >= med_cabinet_total - 1:
        <b>Decent check.</b> You caught most of it. A call or two was off.
    - else:
        <b>Worth a closer look.</b> A few expired or low items slipped past. Easy to miss, easy to fix.
}

{shop_meds: The gaps are on your shopping list now. }<b>Check dates twice a year, keep a 7-day buffer of any prescription, and return old medicines to a pharmacy, never the bin.</b>

+ [Continue]
    -> category_medication

=== med_quiz_pain ===
# CLEAR

<b>Important, but not the priority.</b>

Painkillers and fever reducers are useful, but you can survive without them. {has_elderly: {elderly_relation}'s daily medicine|Daily prescription medication} is critical: missing even one dose could be dangerous.

<i>Always check prescription medicines first.</i>

+ [Continue]
    -> medication_hub

=== med_quiz_right ===
# CLEAR

<b>Correct!</b>

Prescription medicines are the top priority. Missing doses of {has_elderly: daily medicine|prescription medicine} can be life-threatening. Always ensure at least a 7-day supply.

+ [Continue]
    -> medication_hub

=== med_quiz_firstaid ===
# CLEAR

<b>Good idea, but not the first priority.</b>

A first-aid kit is important, but {has_elderly: {elderly_relation}'s|any} daily prescription medication is critical. Without it, health can deteriorate fast.

<i>Check prescription medicines first, then the first-aid kit.</i>

+ [Continue]
    -> medication_hub

=== medication_hub ===
# CLEAR

// Half needs one real task; full = cabinet + pills by day + card (logic review D5, D6)
{med_organized || med_card || med_fridge:
    ~ prep_medication = MAX(prep_medication, 1)
}
{med_cabinet_done && med_organized && med_card:
    ~ prep_medication = 2
}

{current_time >= storm_time:
    -> preparation_hub
}

{med_cabinet_done: ✓ Cabinet checked}
{med_organized: ✓ Pills organized by day}
{med_fridge: ✓ Fridge-medicine plan}
{med_card: ✓ Emergency medicine card}

+ {not med_organized} [🗂️ Organize pills by day (3 min)]
    ~ med_organized = true
    ~ current_time = current_time + 3
    -> med_result_organize

+ {not med_fridge} [🧊 Plan for refrigerated medicines (2 min)]
    ~ med_fridge = true
    ~ current_time = current_time + 2
    -> med_result_fridge

+ {not med_card} [📝 Write an emergency medicine card (3 min)]
    ~ med_card = true
    ~ current_time = current_time + 3
    -> med_result_card

+ [✓ Done with medication]
    -> medication_complete

+ [← Back to preparation]
    -> preparation_hub

=== med_result_fridge ===
# CLEAR

{has_elderly:
    You think about anything that lives in the fridge: {elderly_relation}'s medicines, insulin, certain eye drops.
- else:
    You think about anything that lives in the fridge: insulin, some antibiotics, certain eye drops.
}

With the power out, a fridge stays cold for about <b>4 hours unopened</b>. Beyond that, you'd move cold medicines into a <b>cool bag with ice packs</b> and keep the fridge door shut as much as possible.

<b>Know which of your medicines must stay cold and how long they can be out. Your pharmacist can tell you. For some, a few warm hours is fine; for others it isn't.</b>

+ [Continue]
    -> medication_hub

=== med_result_card ===
# CLEAR

You write a simple card for each person at home: their <b>medicines and doses</b>, any <b>allergies</b>, ongoing <b>conditions</b>, and the numbers for your <b>doctor and pharmacy</b>.

One copy goes in the first-aid kit, and you snap a photo of it on your phone.

<b>If you can't speak for yourself (or someone has to help a family member), this card tells them what matters in seconds. It's one of the most useful things in any emergency kit.</b>

+ [Continue]
    -> medication_hub

=== med_result_organize ===
# CLEAR

{has_elderly:
    You sort {elderly_relation}'s pills into a small box, organized by day. Morning dose, evening dose, clearly separated.

    You place the box by their bed with a glass of water, their reading glasses, and a small bell they can ring if they need you.

    <b>They'll have everything within reach, even in the dark.</b>
- else:
    You sort the pills into a small box, organized by day. Morning dose, evening dose, clearly separated.

    You place the box within easy reach with a glass of water.

    <b>Everything within reach, even in the dark.</b>
}

+ [Continue]
    -> medication_hub

=== medication_complete ===
# CLEAR

{
    - med_cabinet_done && med_organized && med_fridge && med_card:
        ~ prep_medication = 2
        {has_elderly: {elderly_relation}'s medicines are sorted, in date, and within reach. | Your medicines are sorted, in date, and within reach.} Fridge plan and emergency card done. You're well prepared.
    - med_cabinet_done && med_organized && med_card:
        ~ prep_medication = 2
        <b>Well prepared.</b> The cabinet's checked, the pills are sorted and the medicine card is written. A plan for any fridge medicines would round it off.
    - med_organized || med_card || med_fridge:
        ~ prep_medication = MAX(prep_medication, 1)
        <b>Basics done.</b> Still to do: {not med_cabinet_done: Check the cabinet for expired and low stock. }{not med_organized: Organize the pills by day. }{not med_card: Write an emergency medicine card.}
    - med_cabinet_done:
        You've checked the cabinet. Organizing the pills by day and writing a medicine card would make a real difference if things get hard.
    - else:
        You've thought about medication, but haven't done much yet.
}

+ [← Back to preparation]
    -> preparation_hub

=== preparation_complete ===

# CLEAR
{tub_tap_on:
    ~ tub_tap_on = false
    The tub is full. You turn off the tap.
}

~ in_preparation = false

You've done what you can.

{current_time >= storm_time:
    The wind is howling outside. The storm is here.
- else:
    The storm will arrive soon.
}

Time to rest before the worst of it hits.

* [Sleep]
    -> blackout

=== blackout ===
# AUDIOLOOP:
# CLEAR
# SLEEP_FADE

* [Wake up]
    -> wake_up

=== wake_up ===

# CLEAR
# WEATHER_STAGE: 2
# STORM_ARRIVAL
# CLASS: fade-in-scene
# CLASS: room-dark
# BACKGROUND: ../Images/scenes/room-dark.jpg
# AUDIOLOOP: ../Sound/wind.wav

You wake up. The storm has arrived: wind hammering the walls, rattling the windows. The house hum is gone. No heating. No electricity.

* [Look at the time]
    -> check_time_again

=== check_time_again ===
#CLEAR

<span class="clock-display">3:47 AM</span>

The power is out. The storm must have taken down the lines.

* [Reach for a light]
    -> reach_for_light

=== reach_for_light ===
# CLEAR
{not flashlight_search_done:
    <span></span> # FLASHLIGHT_SEARCH
}
-> crisis_night

// ============================================
// CRISIS: NIGHT
// ============================================
=== crisis_night ===
# CLEAR
# CONSEQUENCE: light

// The light in hand is the flashlight unless a headlamp / lantern sits in a better spot
~ temp found_flashlight = light_flashlight && flashlight_spot >= backup_spot

{not search_found:
    ~ phone_drained = true
}

// Battery at dawn: charging beforehand helps; a night as the only light drains it
{
    - info_phone_charged && phone_drained:
        ~ phone_battery = 30
    - info_phone_charged:
        ~ phone_battery = 60
    - phone_drained:
        ~ phone_battery = 9
    - else:
        ~ phone_battery = 23
}

{
    - not search_found && not light_flashlight && not light_headlamp && not light_lantern:
        Your hand closes on nothing. You never set a flashlight aside. There's no light to reach for. Your phone becomes the only lamp, screen blazing as you carry it room to room. By morning it's down to {phone_battery}%.
    - not search_found:
        You never get a proper light in your hands. Your phone screen lights the way, bright enough, but not made for this. By morning it's down to {phone_battery}%.
    - search_known_spot:
        Your hand finds {found_flashlight: the flashlight|your light} exactly where you left it, out of the dark in {search_seconds} seconds. {light_batteries || not found_flashlight: Steady and bright.| The beam is weak (the batteries are nearly gone), but it works.} Your phone stays in your pocket.
    - else:
        You find it eventually, but only after {search_seconds} long, anxious seconds of fumbling through drawers in the pitch black. {light_batteries || not found_flashlight: At least the beam is strong.| And the beam is weak; the batteries are nearly gone.}
}

{search_found:
    {light_rationing:
        You keep it on its lowest useful setting and switch it off whenever you don't need it. This has to last for days, not hours.
    - else:
        You leave it burning bright, not yet thinking about how many more nights this light has to stretch.
    }
}

{light_flashlight:
    <b>A flashlight in a spot you can reach from bed turns a frightening scramble in the dark into a few seconds. Decide the spot, and make sure everyone knows it.</b>
}

* [Continue]
    -> night_heat

=== night_heat ===
# CLEAR
# CONSEQUENCE: heat

{
    - prep_heat == 0:
        {home_heating == "electric": Your electric heating dies the moment the power does.|{home_heating == "wood_gas": No fire is lit, and the house cools fast.|The district heating pump stops and the radiators go cold.}} Within an hour you can see your breath.{home_high_heat_loss:  The exposed walls give up heat even faster.} By dawn,{has_elderly: {elderly_relation} won't stop shivering. They need warmth you can't give them right now.| your fingers are numb and the cold is relentless.}
    - prep_heat == 1:
        You pull every blanket you own and seal the worst of the drafts. Cold, but survivable. {has_elderly: {elderly_relation} sleeps fitfully.| You drift in and out of sleep.} By dawn you can see your breath.
    - heat_stove:
        You light the wood stove before the room drops more than a few degrees. {has_elderly: {elderly_relation} sleeps soundly through the night.| The room holds its warmth all night.}
    - else:
        The sealed warm room holds the heat. {has_elderly: {elderly_relation} sleeps soundly under the extra blankets.| Layers and blankets keep you warm all night.}
}

{home_has_exposed_pipes:
    {heat_pipes: The pipes you wrapped hold through the night.|By morning, a water pipe you didn't wrap has frozen.}
}

* [Morning comes...]
    -> crisis_morning

// ============================================
// CRISIS: MORNING
// ============================================
=== crisis_morning ===
# CLEAR
# CONSEQUENCE: water

The taps run dry. The fridge is warming. The stove won't light.

{med_fridge: As planned, you move the medicines that must stay cold into a cool bag with ice packs.|If anything in the fridge must stay cold, like insulin, you now have to work out what to do with it, in the dark.}

{
    - prep_water == 0:
        You check every cupboard. One half-empty bottle. {has_elderly: {elderly_relation} gets it. You go without.| You ration it carefully. There's not enough.}
    - prep_water == 1:
        You have some water stored. Small cups, no waste. It has to last.
    - else:
        You pour a full glass. {has_elderly: One for {elderly_relation}, one for you.| Enough for everyone.} The supply will last days.
}

* [Continue]
    -> morning_food

=== morning_food ===
# CLEAR
# CONSEQUENCE: food

{
    - prep_food == 0:
        You open every cupboard. A box of crackers, a tin of sardines. That's it. No power means no cooking.
    - prep_food == 1:
        Bread and a few pantry basics. It'll do for today, but the bread won't last and there's nothing you can heat.
    - else:
        Canned food, crackers, energy bars. No cooking needed. You eat without worry.
}

* [Continue]
    -> morning_info

=== morning_info ===
# CLEAR
# CONSEQUENCE: info

{
    - prep_info == 0:
        No radio. Your phone battery is nearly gone. You have no idea what's happening outside or when this ends. The silence is pressing in.
    - prep_info == 1 && not info_radio:
        No radio, so you check your phone for official alerts, sparingly, to save the battery. You know which sources to trust.
    - prep_info == 1:
        You switch on the battery radio. Signal drifts in and out. Fragments. "...power restored to...static...36 hours..." You catch enough to know help is coming. Eventually.
    - else:
        The battery radio comes on clearly. Power restored within 36 hours. You write it down and breathe a little easier.
}

{info_contact_plan: As agreed, you send one short text to your contact person. A reply comes back: everyone is safe.|You try to call family. The network is jammed and calls keep failing. Nobody agreed on a plan, so you don't know who has heard what.}

* [Continue]
    -> morning_medication_check

=== morning_medication_check ===
-> morning_medication

=== morning_medication ===
# CLEAR
# CONSEQUENCE: medication

{
    - prep_medication == 0:
        {has_elderly:
            You search in the dark for {elderly_relation}'s medication. The bottles are jumbled together, labels impossible to read. You guess at the dose and hope it's right.
        - else:
            You search for the medication cabinet in the dark. The bottles are jumbled together, labels impossible to read. You guess at the dose and hope it's right.
        }
    - prep_medication == 1:
        {has_elderly:
            You find {elderly_relation}'s pills but they're loose in a bag. Hard to read the labels in low light. One pill or two? You do your best.
        - else:
            You find the pills but they're loose in a bag. Hard to read the labels in low light. One pill or two? You do your best.
        }
    - not med_organized:
        {has_elderly:
            {elderly_relation}'s medicine card lists every dose. You check it by torchlight and give the right pills.
        - else:
            Your medicine card lists every dose. You check it and take the right one.
        }
    - else:
        {has_elderly:
            {elderly_relation}'s pills are sorted in the bedside box, morning and evening doses clearly separated. They take them without needing help.
        - else:
            Your medication is organized by day. You take the right dose without scrambling in the dark.
        }
}

* [Continue]
    -> crisis_culmination

// ============================================
// CRISIS: CULMINATION
// ============================================
=== crisis_culmination ===
# CLEAR

~ total_prep = prep_water + prep_food + prep_heat + prep_light + prep_info + prep_medication
// A charged power bank tops the phone up; 10% or less leaves one call
{light_powerbank:
    ~ phone_battery = MIN(phone_battery + 40, 100)
}
~ phone_low = phone_battery <= 10
// A flashlight that stayed lost in the dark helped only half (same as its card)
{prep_light > 0 && light_flashlight && phone_drained:
    ~ total_prep = total_prep - MAX(prep_light - 1, 0)
}

{
    - total_prep >= 10:
        You're managing. Warm enough, fed, hydrated, informed. You're in control.

    - total_prep >= 6:
        Some things handled, others not. You're getting by, but it's harder than it should be.

    - total_prep >= 3:
        Cold, hungry, uncertain. Surviving, but barely.

    - else:
        Freezing. Nothing to eat or drink. No idea what's happening outside.
}

+ [Continue]
    -> emergency_situation

// The emergency on its own screen (special look in the app): what is
// happening, what it means, and what to do with the numbers written down
=== emergency_situation ===
# CLEAR

{
    - has_elderly && has_children:
        <span class="em-label">What's happening</span>
        {elderly_relation} is in serious distress. {children_count == 1: Your child needs you here.|Your children need you here.}
        <span class="em-label">What it means</span>
        You can't leave, and the roads are blocked. Help has to come to you. {med_card || med_organized: You know exactly which medicines {elderly_relation} takes, so you can tell the helpers.|You're not sure which pills {elderly_relation} took today, or how many.}
        <span class="em-label">What to do</span>
        <span class="em-do">Look at the numbers you wrote down during the radio broadcast. Which one sends help to you?</span>
    - has_elderly:
        <span class="em-label">What's happening</span>
        {elderly_relation} calls out: weak, strained. Dizzy. Blood pressure feels wrong.{prep_heat == 0:  The cold night has made it worse.}
        <span class="em-label">What it means</span>
        Not life-threatening, but they need medical attention. The roads are blocked. {med_card || med_organized: You know exactly which medicines they take, so you can tell the nurse.|You're not sure which pills they took today, or how many.}
        <span class="em-label">What to do</span>
        <span class="em-do">Look at the numbers you wrote down during the radio broadcast. Which one fits this situation?</span>
    - has_children:
        <span class="em-label">What's happening</span>
        Your child has broken out in hives and their throat is swelling.
        <span class="em-label">What it means</span>
        This could be life-threatening. The roads are blocked.
        <span class="em-label">What to do</span>
        <span class="em-do">Look at the numbers you wrote down during the radio broadcast. Which one do you call for a life-threatening emergency?</span>
    - else:
        <span class="em-label">What's happening</span>
        The power has been out for over 12 hours. {prep_heat == 0: You're lightheaded and cold.|You're warm enough, but the street is still dark.}
        <span class="em-label">What it means</span>
        You're not sure if it's been reported. {prep_heat == 0: You need to report it and get help.|You need to report it.}
        <span class="em-label">What to do</span>
        <span class="em-do">Look at the numbers you wrote down during the radio broadcast. Which one handles power outages?</span>
}

+ {has_elderly && has_children} [Get your phone]
    -> call_rescue_scenario

+ {has_elderly && not has_children} [Get your phone]
    -> call_elderly_medical

+ {not has_elderly && has_children} [Get your phone]
    -> call_child_emergency

+ {not has_elderly && not has_children} [Get your phone]
    -> call_power_outage

// ============================================
// PHONE CALL KNOTS
// ============================================
=== call_elderly_medical ===
# CLEAR
~ current_call_scenario = "elderly_medical"
# PHONE_KEYPAD: elderly_medical

You pick up your phone. The battery shows {phone_battery}%{light_powerbank:  (topped up from your power bank)}.

{phone_low:
    The screen dims to save what's left. You might have one call in it before it dies.
}

You remember the radio broadcast mentioned different numbers for different situations...

+ [Continue]
    -> call_result

=== call_rescue_scenario ===
# CLEAR
~ current_call_scenario = "rescue_coordination"
# PHONE_KEYPAD: rescue_coordination

You pick up your phone. The battery shows {phone_battery}%{light_powerbank:  (topped up from your power bank)}.

{phone_low:
    The screen dims to save what's left. You might have one call in it before it dies.
}

You remember the radio broadcast mentioned different numbers for different situations...

+ [Continue]
    -> call_result

=== call_child_emergency ===
# CLEAR
~ current_call_scenario = "child_emergency"
# PHONE_KEYPAD: child_emergency

You pick up your phone. The battery shows {phone_battery}%{light_powerbank:  (topped up from your power bank)}.

{phone_low:
    The screen dims to save what's left. You might have one call in it before it dies.
}

You remember the radio broadcast mentioned different numbers for different situations...

+ [Continue]
    -> call_result

=== call_power_outage ===
# CLEAR
~ current_call_scenario = "power_outage"
# PHONE_KEYPAD: power_outage

You pick up your phone. The battery shows {phone_battery}%{light_powerbank:  (topped up from your power bank)}.

{phone_low:
    The screen dims to save what's left. You might have one call in it before it dies.
}

You remember the radio broadcast mentioned different numbers for different situations...

+ [Continue]
    -> call_result

// Legacy knot kept for compatibility
=== call_for_help ===
#CLEAR
# PHONE_KEYPAD: grandmother_emergency

You pick up your phone. The battery shows {phone_battery}%{light_powerbank:  (topped up from your power bank)}.

{phone_low:
    The screen dims to save what's left. You might have one call in it before it dies.
}

Grandmother needs help. Not a life-threatening emergency, but she needs medical attention and you can't drive out - the roads are blocked.

{heard_broadcast:
    You remember the radio broadcast mentioned different numbers for different situations...
- else:
    You never heard the emergency numbers. You'll have to guess or try to remember what they might be...
}

<span class="note-hint">🗒️ Check your notes: which number fits this situation?</span>

+ [Continue]
    -> call_result

=== call_result ===
#CLEAR

{call_outcome == "help_success":
    -> ending_good
}
{call_outcome == "help_partial":
    -> ending_partial
}
{call_outcome == "help_delayed":
    -> ending_delayed
}
{call_outcome == "wrong_number":
    {current_call_scenario == "elderly_medical":   -> call_elderly_medical}
    {current_call_scenario == "rescue_coordination": -> call_rescue_scenario}
    {current_call_scenario == "child_emergency":   -> call_child_emergency}
    {current_call_scenario == "power_outage":      -> call_power_outage}
    -> call_for_help
}
{call_outcome == "no_help":
    -> ending_bad
}

-> ending_bad

=== ending_good ===
~ ending_type = "good"
#CLEAR

{
    - has_elderly && has_children:
        Within the hour, a rescue team arrives. They stabilize {elderly_relation} on site and check on {children_count == 1: the child. | the children.}

        "You did the right thing: calling 1247 brought a team directly to you."

    - has_elderly:
        The nurse on 1220 asks you a few questions and tells you what to watch for.

        Within the hour, {elderly_relation} is steadier. "Call 112 straight away if they get worse," the nurse says. "You did the right thing calling."

        You feel a sense of relief.

    - has_children:
        The ambulance arrives in minutes. The paramedics administer epinephrine immediately.

        "You called the right number. A few more minutes and this could have been much worse."

        Your child stabilizes. You breathe again.

    - else:
        The power company logs your report as a priority area. By afternoon, a welfare check team arrives.

        "Good call using 1343. That's exactly what it's for."

        The power comes back on by evening.
}

You were prepared. You paid attention. And when it mattered, you knew exactly what to do.

* [See your results]
    -> ending_summary

=== ending_partial ===
~ ending_type = "partial"
#CLEAR

Help arrives, though it took a bit longer than necessary.

{has_elderly:
    "They'll be fine," they say. "Though you could have called a more specific number for this situation. It would have been faster."

    {elderly_relation} is stabilized. You made a reasonable choice, even if not the perfect one.
- else:
    Help arrives. You made a reasonable choice. It got there, just not as fast as it could have been.
}

* [See your results]
    -> ending_summary

=== ending_delayed ===
~ ending_type = "delayed"
#CLEAR

Help arrives, but it took longer than it should have.

{has_elderly:
    "We need to take {elderly_relation} in," they say. "Calling 112 for a non-emergency tied up critical resources and delayed your call."
- else:
    Calling 112 when it wasn't a life-threatening emergency tied up critical resources and delayed your situation being handled.
}

* [See your results]
    -> ending_summary

=== ending_bad ===
~ ending_type = "bad"
#CLEAR

You wait. Hours pass.

{
    - has_elderly:
        Eventually, a neighbor with a working car checks on you and takes {elderly_relation} to the hospital.

        They recover, but it was close.
    - has_children:
        Eventually, a neighbor drives you and your child to the nearest clinic.

        It was close.
    - else:
        Eventually, a welfare worker doing rounds finds you.

        You recover, but it took far too long.
}

If only you had known the right number to call...

* [See your results]
    -> ending_summary

=== ending_summary ===
# CLEAR
# ENDING_SCREEN
-> END
