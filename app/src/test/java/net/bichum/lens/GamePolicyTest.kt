package net.bichum.lens

import org.junit.Assert.*
import org.junit.Test

class GamePolicyTest {
    @Test fun onlyTwoLocalPagesCanNavigate() {
        assertTrue(GamePolicy.document(GamePolicy.beats+"?x=1"))
        assertTrue(GamePolicy.game(GamePolicy.home+"?root=aa#play"))
        assertFalse(GamePolicy.game(GamePolicy.beats))
        listOf("https://example.org/","file:///tmp/game.html","content://media/1",
            GamePolicy.home+".other",GamePolicy.origin+"/assets/../bad.html","javascript:alert(1)").forEach {
            assertFalse(GamePolicy.document(it))
        }
    }
    @Test fun onlyExpectedApisCanConnect() {
        assertTrue(GamePolicy.api("https://firestore.googleapis.com/v1/"))
        assertTrue(GamePolicy.api("https://identitytoolkit.googleapis.com/v1/accounts"))
        listOf("http://firestore.googleapis.com","https://firestore.googleapis.com.other.invalid",
            "https://firestore.googleapis.com:8443","https://x@firestore.googleapis.com",
            "https://github.com","intent://install","").forEach { assertFalse(GamePolicy.api(it)) }
    }
    @Test fun scopePortraitResponse() {
        assertTrue(GamePolicy.validTicket("1023-3949376832-0"))
        assertFalse(GamePolicy.validTicket("1-2-3-4"))
        assertFalse(GamePolicy.validTicket("1-2-3;"))
    }
    @Test fun requiresTwoConsecutiveHits() {
        val g=FocusGate()
        assertFalse(g.offer("수상:受賞",100))
        assertFalse(g.offer("수상:水上",300))
        assertTrue(g.offer("수상:水上",700))
        assertTrue(g.ready(820))
        assertFalse(g.ready(2200))
        assertFalse(g.offer("수상:水上",3200))
        assertFalse(g.offer(null,3300))
        assertFalse(g.offer("수상:水上",3600))
        g.reset()
        assertFalse(g.offer("수상:水上",4000))
    }
    @Test fun syllableCutsFollowInk() {
        for(inverse in listOf(false,true)){
            val bg=if(inverse) 0xff101010.toInt() else 0xfff6f8fe.toInt()
            val fg=if(inverse) 0xfff6f8fe.toInt() else 0xff101010.toInt()
            val px=IntArray(120*40){bg}
            assertNull(LensInk.edges("유리한",px,120,40,100))
            for(y in 4..35)for(x in 2..117)if(x<43 || x in 48..73 || x>=79)px[y*120+x]=fg
            val cuts=LensInk.edges("유리한",px,120,40,100)
            assertTrue(cuts.size==4 && cuts[0]==100 && cuts[1] in 143..148 && cuts[2] in 174..179 && cuts[3]==220)
        }
    }
}
