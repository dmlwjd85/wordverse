"""구역별 그림 주문서. 한 장에 물건 넷을 띄워 그린 뒤 zones_cut.py가 하나씩 오린다."""
PX=" Style: masterpiece detailed pixel art illustration from a modern cozy indie adventure game, crisp square pixels, clean hand-placed pixel clusters, rich multi-step shading, soft colored rim light, glowing highlights, harmonious limited palette, adorable and magical healing mood. Original design."
BG=" Isolated on a plain flat empty dark navy background, color #0b1528, nothing else in the picture. No text, no letters, no logo, no frame, no border, no user interface."
def four(base,*t):
    return (f"A set of exactly four separate game objects arranged in a two by two grid, with wide empty gaps between them, each one fully visible and about the same size. {base} Top left: {t[0]} Top right: {t[1]} Bottom left: {t[2]} Bottom right: {t[3]}"+PX+BG,576,576)
def one(t,w=768,h=448): return (t+" The whole subject is visible, centered, with a little empty space around it."+PX+BG,w,h)
def wide(t): return ("Very wide side-scrolling game background panorama. "+t+" The land fills the lower half with many layers of depth, the upper half is a plain flat empty dark navy sky, color #0b1528, with no clouds and no stars."+PX+" No text, no letters, no characters, no frame, no user interface.",1024,320)
def ground(t): return (f"Top-down view of {t}, dense detailed ground texture filling the whole picture edge to edge. Style: masterpiece detailed pixel art game tileset texture, crisp square pixels, rich multi-step shading, limited palette, even lighting. No text, no letters, no characters, no frame.",512,256)
SEA="Undersea theme, every object stands on a small patch of pale seabed sand."
SAND="Desert theme, every object stands on a small patch of golden sand."
GRASS="Sunny meadow theme, every object stands on a small patch of fresh green grass with tiny flowers."
WET="Tropical rainforest theme, every object stands on a small patch of mossy jungle ground with ferns."
TALE="Fairy tale storybook theme, every object stands on a small patch of pastel pink cloud."
ICE="Winter wonderland theme, every object stands on a small patch of sparkling snow."
STAR="Outer space theme, every object floats freely or stands on a small piece of purple moon rock."
Z={}
# 구역마다 여덟 가지 자연과 동물
N={}
def add(zone,base,sheets):
    for i,s in enumerate(sheets):
        Z[f'{zone}{i}']=four(base,*[t for _,t in s])
        for k,(n,_) in enumerate(s): N[n]=(f'{zone}{i}',k)
add('sea',SEA,[
 [("s_coral","a big fan-shaped pink and orange coral."),("s_anemone","a purple sea anemone with a tiny striped fish peeking out."),("s_seahorse","a cute orange seahorse with a curled tail."),("s_octopus","a cute small red octopus holding a teacup.")],
 [("s_wreck","the front half of a tiny sunken wooden sailing ship with a lantern."),("s_kelp","a tall clump of swaying green kelp with tiny glowing fish."),("s_ray","a gentle smiling manta ray with a starry blue back."),("s_shell","a big spiral seashell house with a tiny door and warm lit windows.")]])
add('sand',SAND,[
 [("d_cactus","a round green cactus with pink flowers on top."),("d_oasis","a tiny oasis with a blue pond and two palm trees."),("d_camel","a cute smiling camel with a colorful saddle and little bells."),("d_pyramid","a tiny golden pyramid with a glowing open door.")],
 [("d_meerkat","a curious meerkat standing up and looking around."),("d_lizard","a cool little green lizard wearing sunglasses."),("d_pillars","two broken ancient sandstone pillars with ivy."),("d_fossil","a friendly dinosaur skeleton fossil half buried.")]])
add('grass',GRASS,[
 [("m_sunflower","a cluster of tall bright sunflowers."),("m_bees","a tree stump beehive with honey dripping and three round bees."),("m_sheep","a very fluffy white sheep like a cloud."),("m_picnic","a picnic basket with sandwiches and a checkered blanket.")],
 [("m_frog","a small pond with lily pads and a happy green frog."),("m_hay","a golden haystack with a yellow chick on top."),("m_hedgehog","a small hedgehog carrying a red apple."),("m_dandelion","three giant glowing dandelion puffs.")]])
add('jungle',WET,[
 [("j_bloom","one giant pink tropical flower with a glowing center."),("j_banana","a banana tree with bunches of yellow bananas."),("j_toucan","a toucan bird with a huge colorful beak on a branch."),("j_treehouse","a cozy tree house with a rope ladder and lit windows.")],
 [("j_fall","a small mossy rock waterfall with a rainbow."),("j_frog","a bright green tree frog with big red eyes on a large leaf."),("j_sloth","a smiling sloth hanging from a branch."),("j_butterfly","a giant shining blue butterfly.")]])
add('tale',TALE,[
 [("t_castle","a tiny pink and blue castle with pointed towers and flags."),("t_ginger","a small gingerbread house with candy windows and icing."),("t_unicorn","a baby unicorn with a rainbow mane."),("t_teapot","a teapot shaped house with a chimney and a round door.")],
 [("t_lolly","a tree with giant swirly lollipops instead of leaves."),("t_well","a stone wishing well with glowing water and flowers."),("t_horse","a wooden rocking horse with ribbons."),("t_musicbox","an open music box with a tiny dancing ballerina bear.")]])
add('snow',ICE,[
 [("i_bear","a fluffy polar bear cub waving."),("i_sled","a red wooden sled full of presents."),("i_fir","a snowy fir tree with colorful glowing lights and a star."),("i_cocoa","a giant mug of hot cocoa with marshmallows and steam.")],
 [("i_seal","a round baby seal balancing a colorful ball."),("i_cabin","a snowy log cabin with a smoking chimney and warm windows."),("i_owl","a fluffy white snowy owl with golden eyes."),("i_globe","a big snow globe with a tiny village inside.")]])
add('star',STAR,[
 [("u_ring","a small pastel planet with a big shining ring."),("u_ufo","a tiny round flying saucer with a green alien kitten in the glass dome."),("u_station","a cozy round space station with solar panels and lit windows."),("u_hamster","a chubby hamster astronaut in a white space suit.")],
 [("u_comet","a happy smiling comet with a long sparkling blue tail."),("u_rover","a little moon rover with big wheels."),("u_noodle","a floating noodle stall with a red lantern and a steaming bowl."),("u_booth","an old telephone booth glowing blue and full of stars.")]])
# 뜻이 바로 보이는 놀이기구. 넷씩 한 장.
PARK="Magical amusement park theme, each object is a cheerful colorful toy-like park attraction with tiny golden light bulbs."
TOY="Magical amusement park theme, each object is cheerful, colorful and toy-like, instantly recognizable by its silhouette."
def park(*sheets):
    for i,(base,s) in enumerate(sheets):
        Z[f'park{i}']=four(base,*[t for _,t in s])
        for k,(n,_) in enumerate(s): N[n]=(f'park{i}',k)
park(
(PARK,[("a_fountain","a round marble fountain with tall blue water jets splashing."),("a_slide","a tall twisting blue water slide with flowing water and a little pool."),("a_drop","a tall drop tower ride with a ring of seats."),("a_viking","a swinging pirate ship ride hanging on a frame.")]),
(PARK,[("a_bumper","two bumper cars, one red and one blue, bumping into each other with sparks."),("a_wheel","a ferris wheel with colorful round cabins."),("a_carousel","a small carousel with a striped roof and white horses."),("a_swing","a flying chair swing ride spinning with little seats on chains.")]),
(PARK,[("a_loop","a roller coaster loop with a tiny red train going around."),("a_mirror","a big standing magic mirror with a golden frame and shining glass."),("a_haunt","a cute purple haunted house with a smiling ghost at the door."),("a_target","a round red and white archery target with a golden arrow in the center.")]),
(PARK,[("a_stage","a small round concert stage with red curtains, spotlights and a silver microphone on a stand."),("a_firework","a big colorful firework bursting in the shape of a flower above a small launcher box."),("a_seesaw","a perfectly level wooden seesaw with a small rabbit on each end."),("a_scale","a big golden balance scale with two hanging pans.")]),
(PARK,[("a_hammer","a tall strength tester high striker game with a big hammer and a golden bell on top."),("a_claw","a claw machine full of plush toys with a metal claw."),("a_train","a cute round colorful steam train engine with puffs of smoke, side view."),("a_teacup","a giant spinning teacup ride with pink dots on a saucer.")]),
(TOY,[("a_door","a round magical wooden door slightly open with golden light shining out."),("a_window","a big arched window with open shutters, curtains and flowers on the sill."),("a_market","a colorful striped market stall full of fruit and bread."),("a_school","a small friendly brick school building with a bell tower and a clock.")]),
(TOY,[("a_book","a giant open book standing upright with a little paper castle popping up from its pages."),("a_brush","a giant calligraphy brush standing in a black ink stone with ink splashes."),("a_easel","a wooden easel with a colorful landscape painting and a paint palette."),("a_mail","a red mailbox with flying paper letters.")]),
(TOY,[("a_lamp","an old brass oil lantern with a warm glowing flame."),("a_sun","a round smiling golden sun with short thick rays."),("a_moon","a crescent moon cradle with a sleeping baby bear in a nightcap."),("a_scope","a big golden telescope on a wooden tripod pointing up.")]),
(TOY,[("a_cotton","a cotton candy machine with a huge fluffy pink cloud of cotton candy."),("a_umbrella","a colorful umbrella with raindrops falling from a small grey cloud above it."),("a_snowman","a jolly snowman with a red scarf and a carrot nose."),("a_ice","a big shining clear blue ice cube with a star frozen inside.")]),
(TOY,[("a_fire","a cozy crackling campfire with big orange flames and logs."),("a_melt","a giant melting strawberry ice cream cone dripping."),("a_thermo","a giant round thermometer with a red tube and a smiling bulb."),("a_pinwheel","a big colorful paper pinwheel on a stick with swirling wind lines.")]),
(TOY,[("a_bolt","a tall tesla coil tower with bright yellow lightning bolts."),("a_leaf","one giant fresh green leaf with a ladybug and a dew drop."),("a_fruit","a fruit tree full of big red apples and oranges with a basket."),("a_sprout","a big flower pot with a smiling green sprout growing out.")]),
(TOY,[("a_worm","a cute green caterpillar with colorful round segments and a big smile."),("a_lion","a roaring baby lion with a fluffy mane."),("a_dragon","a friendly long green eastern dragon with golden horns curled up."),("a_grill","a barbecue grill with a big piece of meat on the bone.")]),
(TOY,[("a_rice","a big blue bowl full of steaming white rice with a spoon."),("a_kettle","a whistling red kettle with big puffs of white steam."),("a_cake","a round strawberry cake with one slice pulled out."),("a_egg","a big cracked egg shell with a yellow chick popping out.")]),
(TOY,[("a_chest","an open wooden treasure chest full of glowing jewels and gold coins."),("a_trophy","a big shining golden trophy cup with a ribbon and confetti."),("a_magic","a black magician top hat with a white rabbit and a magic wand."),("a_workshop","a little robot carpenter with a hammer at a workbench full of tools.")]),
(TOY,[("a_magnet","a big red horseshoe magnet pulling metal nuts and bolts."),("a_mine","a mine cart full of colorful gems with a pickaxe."),("a_rock","a big round grey rock with moss and a sleepy face."),("a_mount","a miniature green mountain with a snowy top, clouds and a tiny path with a flag.")]),
(TOY,[("a_sandcastle","a detailed sandcastle with tiny flags and a bucket."),("a_island","a tiny round island with one palm tree and a beach."),("a_submarine","a small round teal and copper submarine with a glowing round window."),("a_duck","a yellow rubber duck swim ring floating in a small blue pool.")]),
(TOY,[("a_bubble","a cute soap bubble machine blowing many shiny rainbow bubbles."),("a_bridge","a curved wooden bridge over a small stream with lanterns."),("a_blocks","a tall stack of colorful toy building blocks."),("a_wall","a strong castle brick wall with a gate and a small duck guard with a helmet and shield.")]),
(TOY,[("a_podium","a winner podium with three steps and a checkered finish flag on the highest step."),("a_puzzle","four big colorful puzzle pieces joined together."),("a_family","a bear family, a papa bear, a mama bear and a baby bear hugging."),("a_suitcase","a brown travel suitcase with stickers, a hat and a map.")]),
(TOY,[("a_crown","a big golden crown with red jewels on a purple cushion."),("a_heart","a big shiny glowing red heart shaped balloon with a ribbon."),("a_bulb","a big glowing yellow light bulb with a happy face and little sparks."),("a_mouth","a funny round red monster face with a huge open laughing mouth and a tongue.")]),
(TOY,[("a_hand","a big white cartoon glove hand waving with the palm open."),("a_hat","a tall stack of colorful funny hats on a hat stand."),("a_laundry","a clothes line between two poles with fluffy colorful towels hanging."),("a_yarn","a kitten playing with a big red ball of yarn.")]),
(TOY,[("a_needle","a round tomato pin cushion with big shiny needles and thread."),("a_broom","a flying magic broom with a ribbon and sparkles."),("a_flute","a wooden flute with colorful musical notes floating around."),("a_drum","a big red drum with two drumsticks and golden ropes.")]),
(TOY,[("a_chair","a cozy red armchair with a cushion and a sleeping cat."),("a_jackbox","an open jack in the box toy with a smiling clown bear on a spring."),("a_gym","a teddy bear in sportswear stretching and lifting a small dumbbell."),("a_bandage","a teddy bear with a bandage on its head and arm holding a first aid kit.")]),
(TOY,[("a_sign","a wooden signpost with several blank colorful arrows pointing in different directions."),("a_buzzer","a game show table with a big round red push button and a green circle light above."),("a_safe","a round golden padlock with a big key and chains."),("a_mole","a whack-a-mole game box with cute moles popping out of holes and a toy hammer.")]),
(TOY,[("a_snake","a long curvy winding snake shaped slide in green stripes."),("a_vase","an ancient painted clay vase on a museum stand."),("a_globe","a big colorful earth globe on a golden stand."),("a_vending","a cute vending machine full of colorful drinks and snacks.")]),
(PARK,[("d_balloon","a hot air balloon with sunset colored stripes and a wicker basket."),("k_popcorn","a colorful popcorn cart with a striped roof and popping popcorn."),("k_ticket","a cute round ticket booth with a striped roof and little flags."),("k_lamp","a street lamp with a glowing crescent moon as its light and hanging pennant flags.")]),
(TOY,[("a_giraffe","a baby giraffe with a very long neck wearing a scarf."),("a_elephant","a big round blue circus elephant sitting on a small striped ball."),("a_rocket","a cute red and white rocket launching with fire and smoke."),("a_hourglass","a giant hourglass with glowing golden sand.")]),
)
V={
'sea':["A huge colorful coral reef cliff underwater with arches, sea fans, glowing plants, schools of small fish and a sunken stone temple, wide floating landmass shape.","A wide sunken pirate galleon resting on a reef covered in glowing coral and anemones, tiny fish swimming around it."],
'sand':["A wide desert canyon with layered red rock mesas, a waterfall oasis and palm trees at the bottom, floating landmass shape.","A wide desert city of golden domed houses and towers with colorful awnings on a big sand dune, warm lit windows, floating landmass shape."],
'grass':["A wide rolling green hill with a windmill village, flower fields in stripes, a winding river and tiny sheep, floating landmass shape.","A gigantic old oak tree with a swing and flower meadow around it, a small train bridge and a pond, floating landmass shape."],
'jungle':["A wide tropical rainforest cliff with several tall waterfalls, mist, giant leaves, vines and colorful birds, floating landmass shape.","A wide rainforest village of tree houses connected by rope bridges, lanterns glowing between giant trees, floating landmass shape."],
'tale':["A big magical fairy tale castle with many pastel towers and flags standing on fluffy pink clouds with a rainbow, wide shape.","A wide candy land hill with lollipop trees, chocolate river, cream mountains and donut bridge on pastel clouds."],
'snow':["A wide snowy mountain with a cozy village of lit cabins, fir trees, a frozen waterfall and a tiny ski slope, floating landmass shape.","A wide glowing blue ice cave cliff with giant crystals and icicles and a frozen lake, floating landmass shape."],
'star':["A gigantic pastel gas planet with beautiful wide shining rings and two little moons.","A wide floating asteroid city with colorful domes, neon lights, a big telescope and little rockets docking."]}
for z,ts in V.items():
    for i,t in enumerate(ts): Z[f'v_{z}{i}']=one(t)
G={
'sea':"a round archway made of colorful coral, shells and starfish with glowing pearls","sand":"a round archway made of carved golden sandstone with blue jewels and palm leaves","grass":"a round archway made of wood covered with blooming roses, daisies and ivy","jungle":"a round archway made of twisted tree roots, giant leaves, orchids and hanging vines","tale":"a round archway made of candy canes, cream, colorful macarons and ribbons","snow":"a round archway made of shining ice, snowflakes and little hanging lanterns","star":"a round ring gate made of glowing neon star lights and silver metal"}
for z,t in G.items(): Z[f'gate_{z}']=one(f"One roller coaster tunnel entrance gate, seen straight from the front: {t}. The middle of the arch is a big empty round opening showing only the plain dark navy background.",512,512)
W={
'sea':"The bottom of a turquoise sea: coral reefs, sea grass hills, rock arches and distant blue underwater mountains.",
'sand':"A desert at sunset: many layers of golden and orange sand dunes, far red rock mesas and tiny pyramids.",
'grass':"A green countryside: many layers of rolling hills with flower fields, small woods, tiny red-roofed villages and windmills.",
'jungle':"A deep tropical rainforest: layers of dense emerald trees, giant leaves, misty waterfalls and far green mountains.",
'tale':"A fairy tale kingdom: layers of fluffy pink and lavender clouds with tiny pastel castles, towers and candy trees.",
'snow':"A winter land: layers of snowy hills with fir trees, small lit cabins and far icy blue mountains.",
'star':"A violet moon landscape: layers of purple crater hills, glowing crystals, small dome houses and observatories."}
for z,t in W.items(): Z[f'w_{z}']=wide(t)
F={'sea':"a sandy sea floor with ripples, small shells, pebbles, bits of coral and patches of sea grass",'sand':"golden desert sand with wind ripples, small stones and tiny dry plants",'grass':"a fresh green meadow with grass tufts, tiny white and yellow flowers and small pebbles",'jungle':"a dark green rainforest floor with moss, ferns, fallen leaves, roots and tiny mushrooms",'tale':"fluffy pastel pink and lilac clouds with sprinkles, tiny candies and swirls of cream",'snow':"sparkling pale blue snow with soft drifts, tiny ice crystals and small tracks",'star':"flat dusty purple sand ground seen very close up, with many tiny pebbles, small dents, sprinkled glowing blue crystal chips and star dust"}
for z,t in F.items(): Z[f'g_{z}']=ground(t)
CART="a small round wooden roller coaster cart, painted red with golden trim, golden star ornament and tiny warm lantern"
PAL="a small plump puffy five-pointed yellow star creature with soft rounded tips"
R={
'cartB':(f"{CART}, seen exactly from behind, driving straight away from the viewer. {PAL}, seen from behind, sits in the cart with both side tips raised high in joy."+PX+BG,400,400),
'cartF':(f"{CART}, front three-quarter view. {PAL} with small black shiny dot eyes, pink cheeks and a big open happy smile sits in the cart and waves one tip."+PX+BG,400,400)}
# 넷 중 하나만 어색할 때 따로 크게 다시 그린다. seeds.json에 "이름": 번호를 적으면 이 그림을 쓴다.
def solo(t): return (t+" Single object, seen from the front, the whole subject is visible, centered, with a little empty space around it."+PX+BG,400,400)
S={
'a_drop':solo("An amusement park drop tower ride: a very tall slim colorful steel tower with golden light bulbs, a ring of seats with happy small animals sliding down along it, a round red base."),
'a_swing':solo("An amusement park flying chair swing ride: a tall central pole with a wide round striped roof on top, many small chairs hanging on chains all around and flying outward."),
'a_seesaw':solo("A playground seesaw: one long straight horizontal red plank perfectly level, balanced on a small blue triangle support in the middle, a small white rabbit sitting on the left end and a small brown rabbit sitting on the right end, both at the same height."),
'a_hammer':solo("A carnival high striker strength game: a tall colorful vertical board like a ruler with light bulbs and a big golden bell on top, a round red target button at the bottom and a big wooden mallet leaning next to it."),
'a_teacup':solo("An amusement park spinning teacup ride: one giant pastel teacup with pink heart dots and a handle on a round spinning platform, two small happy bears sitting inside the cup."),
'a_brush':solo("A big Asian calligraphy brush with a bamboo handle and a soft black pointed tip standing upright on a sheet of white paper, next to a small black ink stone, one bold black brush stroke on the paper."),
'u_booth':solo("A cute round space telephone stand: a big retro yellow telephone handset resting on a short pink mushroom shaped post with a round dial, a clear glass bubble roof with small glowing stars, standing on a small purple moon rock."),
'a_school':solo("A small friendly two-story school building with a red brick wall, a round clock in the middle, big windows, a golden bell and a small green flag on the roof."),
's_seahorse':solo("A cute orange seahorse with a long curled spiral tail and no legs, small fins, floating above a small patch of pale sand with a few shells, side view."),
}
# 비행선. 왼쪽에 앞모습, 오른쪽에 뒷모습을 한 장에 그려 같은 배로 만든다.
def ship(t): return (f"Game character turnaround sheet of one single flying vehicle, shown exactly twice side by side with a wide empty gap between them. Left: front three-quarter view facing left. Right: the very same vehicle seen exactly from behind, flying straight away from the viewer. The vehicle is {t} The pilot is a small plump puffy five-pointed yellow star creature with small black shiny dot eyes and pink cheeks, sitting on it, waving happily in the left picture and seen from behind in the right picture. No wheels touching ground, floating in the air."+PX+BG,800,400)
A={
# 캐치헌터 랭크 함대
'h1':ship("a big folded white paper airplane with red pencil stripes and a tiny red flag."),
'h2':ship("a light wooden glider with wide orange fabric wings shaped like butterfly nets and a small propeller."),
'h3':ship("a shiny yellow and green beetle shaped flying boat with open wing cases, transparent buzzing wings and brass legs."),
'h4':ship("a small round green wooden scout boat shaped like an acorn cup, with two green leaf shaped wings on its sides and a giant brass magnifying glass mounted at the front."),
'h5':ship("a blue octopus shaped flying submarine with round glowing portholes and curled mechanical tentacles as thrusters."),
'h6':ship("an indigo owl shaped night airship with big round glowing yellow window eyes, feathered metal wings and small lanterns."),
'h7':ship("a sleek violet manta ray shaped flyer with wide glowing wings, crystal engine and a long light tail."),
'h8':ship("a luxurious round open top pink flying carriage with heart patterns, gold trim, fluttering ribbons and two big golden propellers on its left and right sides."),
'h9':ship("a silver wolf shaped fast sky ship with shining armor plates, moon engines and flowing blue light mane."),
'h10':ship("a magnificent golden eastern dragon shaped sky ship with a long curved body, glowing jewels, cloud engines and red silk sails."),
# 비춤 어휘 별빛 함대
's1':ship("a round transparent soap bubble capsule with a cushion seat and two tiny white wings."),
's2':ship("a round fluffy bumblebee helicopter with yellow and brown stripes, a small rotor on top and a honey jar engine."),
's3':ship("a hot air balloon that looks like a big round watermelon with a green striped balloon and a red slice shaped basket."),
's4':ship("a flying cream colored teapot with blue flower patterns, steam puffing from the spout as an engine and tea cup side pods."),
's5':ship("a fluffy white cloud sheep airship with curly horns, a little wooden saddle seat and small bells."),
's6':ship("a giant open flying book with white feather wings, a red bookmark ribbon tail and a glowing reading lamp."),
's7':ship("a round flying carousel airship with a pink striped roof, golden lights and little wooden horses around."),
's8':ship("a chubby yellow and sky blue rocket bus with round windows, a red nose cone and big flame boosters."),
's9':ship("a fairy tale crystal carriage pulled by nothing, with rainbow wings, a white unicorn head figure at the front and golden curls."),
's10':ship("a small floating sky castle on a glowing cloud island with towers, blue roofs, waterfalls and big golden propellers."),
}
A_ROOM=("Inside a cozy magical airship garage hangar at night, wide view: a big empty round wooden platform with soft light on the left side, tool shelves, ropes, paint buckets, hanging lanterns, gears and spare propellers on the walls, a big open arched gate showing a starry purple sky, dark calm empty wall on the right side."+PX+" No text, no letters, no characters, no vehicles, no frame, no user interface.",768,440)
Z['garage']=A_ROOM
