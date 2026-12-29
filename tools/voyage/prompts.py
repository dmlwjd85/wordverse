PX=" Style: masterpiece detailed pixel art illustration from a modern cozy indie adventure game, crisp square pixels, clean hand-placed pixel clusters, rich multi-step shading, soft colored rim light, glowing highlights, harmonious limited palette, adorable and magical healing mood. Original design. Isolated on a plain flat empty dark navy background, color #0b1528, nothing else in the picture. No text, no letters, no logo, no frame, no border, no user interface."
C=" The whole subject is visible, centered, with a little empty space around it."
STAR="a small plump puffy five-pointed yellow star creature with soft rounded tips"
PL="A tiny round toy planet floating in space, like a miniature world in a storybook. The ball-shaped planet body is large and its middle front area is smooth and simple. "
P={
# 길동무
'boat':(f"A tiny round-bottomed wooden toy sailboat floating in the air, seen exactly from behind, sailing straight away from the viewer. {STAR}, seen from behind, sits in the middle of the boat. One big curved cream sail glows softly pale gold above it. A tiny round paper lantern hangs at the back, glowing warm orange."+C+PX,512,512),
'boatL':(f"A tiny round-bottomed wooden toy sailboat floating in the air, three-quarter view from behind, turning toward the left. {STAR} sits in it, seen from behind, leaning left. One big curved cream sail glows softly pale gold. A tiny round paper lantern hangs at the back, glowing warm orange."+C+PX,512,512),
'boatF':(f"A tiny round-bottomed wooden toy sailboat floating in the air, front three-quarter view. {STAR} with small black shiny dot eyes, pink cheeks and a big open happy smile stands in it and waves one tip. One big curved cream sail glows softly pale gold. A tiny round paper lantern glows warm orange."+C+PX,512,512),
# 별 (행성)
'p_sea':(PL+"It is a turquoise ocean planet with small white-crested waves, a tiny sandy beach with two palm trees and a little red-and-white lighthouse standing on its top edge."+C+PX,512,512),
'p_forest':(PL+"It is a mossy green forest planet, tiny round trees and red mushrooms and one small cottage with a warm lit window growing on its top edge, a few fireflies."+C+PX,512,512),
'p_blossom':(PL+"It is a pale pink planet covered with petals, one big fluffy cherry blossom tree and a tiny wooden bench on its top edge."+C+PX,512,512),
'p_snow':(PL+"It is a pale blue snowy planet with sparkling ice, tiny snowy fir trees and a small round igloo with warm light on its top edge."+C+PX,512,512),
'p_cake':(PL+"It is a cream and strawberry dessert planet, vanilla cream dripping down over a caramel body, a big strawberry, wafer sticks and colorful sprinkles on its top edge."+C+PX,512,512),
'p_wind':(PL+"It is a golden wheat field planet in evening light, a small windmill with big sails and a tiny hay cart on its top edge."+C+PX,512,512),
'p_crystal':(PL+"It is a deep violet planet with big glowing amethyst and aqua crystals growing on its top edge and small shining craters."+C+PX,512,512),
'p_book':(PL+"It is a warm brown library planet, tall stacks of tiny colorful books, a little ladder and a glowing desk lamp on its top edge."+C+PX,512,512),
'p_town':(PL+"It is a teal planet with a tiny crowded town of colorful little houses with many warm lit windows and a small clock tower on its top edge, thin swirling ring of stars around the planet."+C+PX,512,512),
'p_spring':(PL+"It is an orange rocky planet with a small steaming hot spring pool, a tiny pine tree and little stone lanterns on its top edge."+C+PX,512,512),
# 잠든 별
'z_moon':("A small round sleeping planet creature, dusky blue-grey moon rock ball with a few craters, two peacefully closed curved eyes and a tiny smiling mouth in the middle of its face, pink cheeks, wearing a droopy striped nightcap with a pompom."+C+PX,512,512),
# 볼거리
'whale':("A gentle huge baby whale swimming through the air, full side view facing left, deep indigo back, its pale belly glows like a galaxy with tiny stars and pink and teal nebula, small kind eye, happy smile, long flippers, tiny glowing white flowers growing on its back."+C+PX,768,512),
'jelly':("One cute glowing jellyfish floating, front view, translucent round bell with pink to aqua gradient, small smiling face with dot eyes, long frilly ribbon tentacles hanging down."+C+PX,512,640),
'fox':("A small fluffy baby fox with cream and apricot fur, curled up asleep on a puffy pink and lavender cloud, closed eyes, big fluffy tail as a blanket, tiny golden stars on the cloud."+C+PX,576,448),
'rabbit':("A tiny floating island of pale moon rock with small craters and glowing crystals underneath. On top a small fluffy white rabbit pounds rice cake in a little wooden mortar with a wooden mallet beside a glowing paper lantern."+C+PX,512,512),
'turtle':("A gentle giant sea turtle swimming through the air, three-quarter side view facing right, teal skin with tiny star freckles, sleepy kind eyes. On its round shell grows a little garden with tiny trees and one very small cottage with warm lit windows."+C+PX,640,512),
'penguin':("A small round baby penguin sitting happily in a rocket made from a brown cardboard box with paper fins, wearing a round glass fishbowl helmet, waving one wing, colorful star-shaped sparks coming out of the back, side view facing left."+C+PX,576,448),
}
Q=C+PX
def prop(t,w=384,h=384): return (t+" Single small object standing upright, seen straight from the front."+Q,w,h)
P.update({
'r_light':prop("A tiny red-and-white striped lighthouse with a glowing warm lamp on a small rock."),
'r_cottage':prop("A tiny storybook cottage with a round teal roof, a smoking chimney and warm glowing round windows, flowers at the door."),
'r_tree':prop("One big fluffy round green tree with a tiny swing and small red fruits."),
'r_cherry':prop("One fluffy cherry blossom tree full of glowing pale pink blossoms with a few falling petals."),
'r_igloo':prop("A small round snow igloo with warm light inside and one tiny snowman beside it."),
'r_mill':prop("A tiny wooden windmill with four big cream sails and a round door."),
'r_crystal':prop("A cluster of tall glowing amethyst and aqua crystals."),
'r_books':prop("A tall wobbly stack of colorful old books with a little glowing desk lamp and a sleeping cat on top."),
'r_shroom':prop("A tiny mushroom house with a big red white-spotted cap, a little door and a lit window."),
'r_palm':prop("Two small palm trees with coconuts on a little sand dune, with a striped beach parasol."),
'r_clock':prop("A tiny colorful clock tower with a round clock face without numbers and little warm windows."),
'r_cake':prop("A small strawberry cream cake house with a wafer door and candy windows."),
'r_scope':prop("A tiny round observatory dome with a big brass telescope pointing up."),
'r_tent':prop("A small striped round camping tent glowing warm from inside, with a tiny campfire."),
'z_star':("A small round sleeping planet creature, dusky lavender-grey moss-covered ball, two peacefully closed curved eyes and a small open snoring mouth, pink cheeks, wearing a long droopy teal nightcap with little yellow stars."+Q,512,512),
'c_pink':("One big fluffy cumulus cloud bank floating in space, soft rose, peach and lavender colors, glowing golden light on the upper edges, tiny stars caught in it, wide shape."+Q,768,448),
'c_teal':("One big fluffy cumulus cloud bank floating in space, deep violet and teal colors, glowing aqua light on the upper edges, tiny stars caught in it, wide shape."+Q,768,448),
'bottle':("A small floating glass bottle with a cork, a rolled paper letter glowing gold inside, tied with a tiny red ribbon."+Q,384,384),
'gift':("A small glowing gift box with a big yellow star-shaped ribbon, lid slightly open with golden light and tiny stars coming out."+Q,384,384),
'land':("Top-down view of a lush fairy meadow, dense detailed ground texture filling the whole picture edge to edge: grass tufts, tiny flowers, small pebbles, little winding paths, small ponds, mossy patches. Style: masterpiece detailed pixel art game tileset texture, crisp square pixels, rich multi-step shading, limited palette. No text, no letters, no characters, no frame.",512,256),
'sea':("Top-down view of a gentle stylized ocean surface, dense detailed texture filling the whole picture edge to edge: curling wave lines, foam swirls, tiny islands, small reefs, sparkles. Style: masterpiece detailed pixel art game tileset texture, crisp square pixels, rich multi-step shading, limited palette. No text, no letters, no characters, no frame.",512,256),
})
