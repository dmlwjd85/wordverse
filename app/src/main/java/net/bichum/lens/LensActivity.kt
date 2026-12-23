package net.bichum.lens

import android.Manifest
import android.annotation.SuppressLint
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Bundle
import android.webkit.*
import android.widget.FrameLayout
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.addCallback
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts.*
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowCompat
import androidx.lifecycle.lifecycleScope
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import kotlinx.coroutines.*
import org.json.JSONObject
import java.io.ByteArrayInputStream
import kotlin.coroutines.resume

class LensActivity : ComponentActivity() {
    private lateinit var root: FrameLayout
    private lateinit var web: WebView
    private val reader = lazy { LocalReader() }
    private var pane: CameraPane? = null
    private var pending: JSONObject? = null
    private var selection: Job? = null
    private var page = 0
    private val picker = registerForActivityResult(PickVisualMedia()) { uri ->
        val action = pending ?: return@registerForActivityResult
        pending = null
        val ticket = action.optString("id")
        if (uri == null) { returnPortrait(ticket,null); return@registerForActivityResult }
        if (!GamePolicy.game(web.url)) return@registerForActivityResult
        selection = lifecycleScope.launch {
            try {
                val portrait = ticket.isNotEmpty()
                if (!portrait) toast("사진에서 글자를 읽고 있어요.")
                val image = reader.value.decode(contentResolver,uri,if(portrait) 900 else 2048)
                if (portrait) returnPortrait(ticket, reader.value.portrait(image))
                else {
                    val data = reader.value.frame(image,minOf(image.width,image.height)/2)
                    call("window.LensApp?.photo($data)")
                }
            } catch (e: CancellationException) { throw e }
            catch (_: Exception) { toast("읽을 수 없는 사진이에요. 다른 사진을 골라 주세요."); returnPortrait(ticket,null) }
        }
    }
    private val permission = registerForActivityResult(RequestPermission()) { granted ->
        val action = pending ?: return@registerForActivityResult
        pending = null
        if (granted) showCamera(action) else {
            returnPortrait(action.optString("id"),null)
            toast("카메라를 쓰려면 설정에서 권한을 켜 주세요. 사진 선택과 연습은 계속 쓸 수 있어요.")
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window,false)
        root = FrameLayout(this).apply { setBackgroundColor(Color.rgb(6,14,38)) }
        setContentView(root)
        ViewCompat.setOnApplyWindowInsetsListener(root) { v, insets ->
            val safe = insets.getInsets(WindowInsetsCompat.Type.systemBars() or
                WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime())
            v.setPadding(safe.left,safe.top,safe.right,safe.bottom)
            WindowInsetsCompat.CONSUMED
        }
        web = WebView(this)
        root.addView(web)
        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this)).build()
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            javaScriptCanOpenWindowsAutomatically = false
            setSupportMultipleWindows(false)
        }
        web.setBackgroundColor(Color.rgb(6,14,38))
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean =
                !GamePolicy.document(request.url.toString())
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                val url = request.url.toString()
                if (request.url.encodedPath.orEmpty().startsWith("/assets/game/") &&
                    url.startsWith(GamePolicy.origin + "/assets/game/") &&
                    (!request.isForMainFrame || GamePolicy.document(url))) {
                    loader.shouldInterceptRequest(request.url)?.let { return it }
                }
                if (!request.isForMainFrame && GamePolicy.api(url)) return null
                return WebResourceResponse("text/plain","UTF-8",403,"Blocked",emptyMap(),ByteArrayInputStream(byteArrayOf()))
            }
            override fun onPageStarted(view: WebView, url: String, icon: android.graphics.Bitmap?) {
                page++
                pending = null
                selection?.cancel()
                closeCamera()
            }
        }
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(web,"HunterDevice",setOf(GamePolicy.origin)) { view, msg, origin, top, _ ->
                if (top && GamePolicy.game(view.url) && origin.toString().trimEnd('/') == GamePolicy.origin) {
                    val text = runCatching { msg.data }.getOrNull().orEmpty()
                    if (text.length in 1..384) runCatching { JSONObject(text) }.getOrNull()?.let(::command)
                }
            }
        } else toast("카메라와 사진 기능을 쓰려면 Android 시스템 WebView를 업데이트해 주세요.")
        onBackPressedDispatcher.addCallback(this) {
            when {
                pane != null -> { returnPortrait(pane?.ticket.orEmpty(),null); closeCamera() }
                selection?.isActive == true -> selection?.cancel()
                !GamePolicy.game(web.url) -> web.loadUrl(GamePolicy.home)
                else -> lifecycleScope.launch {
                    val tag = page
                    if (call("window.LensApp?.back()") != "true" && page == tag) finish()
                }
            }
        }
        web.loadUrl(GamePolicy.home)
    }

    private fun command(action: JSONObject) {
        if (pending != null || pane != null || selection?.isActive == true || !hasWindowFocus()) return
        val kind = action.optString("command")
        if (kind !in setOf("selfie","camera","portrait","photo")) return
        if (kind == "selfie" || kind == "portrait") {
            if (!GamePolicy.validTicket(action.optString("id"))) return
        } else action.remove("id")
        pending = action
        try {
            when {
                kind == "photo" || kind == "portrait" ->
                    picker.launch(PickVisualMediaRequest(PickVisualMedia.ImageOnly))
                checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED ->
                    permission.launch(Manifest.permission.CAMERA)
                else -> { pending = null; showCamera(action) }
            }
        } catch (_: Exception) {
            pending = null
            returnPortrait(action.optString("id"),null)
            toast("카메라나 사진 선택기를 열지 못했어요.")
        }
    }
    private fun showCamera(action: JSONObject) {
        if (!GamePolicy.game(web.url) || pane != null) return
        pane = CameraPane(this,reader.value,action.optString("id"),action.optBoolean("motion"),action.optBoolean("haptic"))
        root.addView(pane)
        pane?.start()
    }
    internal fun closeCamera() {
        pane?.let { it.stop();root.removeView(it) }
        pane = null
    }
    internal fun toast(message: String) = Toast.makeText(this,message,Toast.LENGTH_LONG).show()
    internal fun returnPortrait(id: String, data: String?) {
        if (!GamePolicy.validTicket(id) || !GamePolicy.game(web.url)) return
        val photo = if(data == null) "null" else JSONObject.quote(data)
        web.evaluateJavascript("window.HunterPortrait?.(" + JSONObject.quote(id) + "," + photo + ")",null)
    }
    internal suspend fun call(expression: String): String {
        if (!GamePolicy.game(web.url)) return "null"
        val tag = page
        return withTimeoutOrNull(5000) {
            suspendCancellableCoroutine { cont ->
                web.evaluateJavascript(expression) { if (cont.isActive) cont.resume(if(tag==page) it ?: "null" else "null") }
            }
        } ?: "null"
    }
    override fun onPause() { web.evaluateJavascript("window.HunterVoice?.stop()",null);web.onPause();super.onPause() }
    override fun onResume() { super.onResume();web.onResume() }
    override fun onDestroy() {
        closeCamera()
        selection?.cancel()
        if (reader.isInitialized()) reader.value.close()
        root.removeView(web)
        web.destroy()
        super.onDestroy()
    }
}
