package net.bichum.lens

import android.graphics.*
import android.graphics.drawable.GradientDrawable
import android.os.SystemClock
import android.text.SpannableString
import android.text.style.ForegroundColorSpan
import android.view.*
import android.widget.*
import androidx.camera.core.*
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.*
import org.json.JSONObject
import kotlin.math.roundToInt

/** The TextureView snapshot is already cropped, mirrored and rotated exactly as shown. */
internal class CameraPane(private val host: LensActivity, private val reader: LocalReader,
                          val ticket: String, private val motion: Boolean, private val haptic: Boolean) : FrameLayout(host) {
    private val selfie = ticket.isNotEmpty()
    private val preview = PreviewView(host).apply {
        implementationMode = PreviewView.ImplementationMode.COMPATIBLE
        scaleType = PreviewView.ScaleType.FILL_CENTER
        contentDescription = if (selfie) "자격증 사진 미리보기" else "낱말 탐색 카메라"
    }
    private val scope = CoroutineScope(SupervisorJob(host.lifecycleScope.coroutineContext[Job]) + Dispatchers.Main.immediate)
    private var provider: ProcessCameraProvider? = null
    private var source: Preview? = null
    private var camera: androidx.camera.core.Camera? = null
    private var busy = false
    private var generation = 0
    private val gate = FocusGate()
    private var current: JSONObject? = null
    private val aqua = Color.rgb(121,255,228)
    private val gold = Color.rgb(255,211,85)
    private val dark = Color.rgb(10,24,46)
    private fun dp(n: Int) = (n*resources.displayMetrics.density).roundToInt()
    private fun pill(color: Int) = GradientDrawable().apply { setColor(color);cornerRadius=dp(32).toFloat() }
    private val hint = TextView(host).apply {
        setTextColor(Color.WHITE); textSize=16f;gravity=Gravity.CENTER
        setPadding(dp(12),dp(10),dp(12),dp(10))
        background=pill(0xCA07142A.toInt());text="카메라 준비 중…"
        maxLines=2
    }
    private val ring = object: View(host) {
        private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
        private val mask = Path()
        override fun onDraw(canvas: Canvas) {
            val cx = width/2f
            val cy = height/2f
            val r = radius(width,height).toFloat()
            mask.apply {
                rewind()
                fillType=Path.FillType.EVEN_ODD
                addRect(0f,0f,width.toFloat(),height.toFloat(),Path.Direction.CW)
                addCircle(cx,cy,r,Path.Direction.CW)
            }
            paint.style=Paint.Style.FILL
            paint.color=0x78020A1D
            canvas.drawPath(mask,paint)
            paint.style=Paint.Style.STROKE;paint.strokeWidth=dp(3).toFloat()
            paint.color=if(current!=null) gold else aqua
            canvas.drawCircle(cx,cy,r,paint)
            if (!selfie) {
                for (s in listOf(-1,1)) canvas.drawLine(cx+s*r*.85f,cy,cx+s*r,cy,paint)
            }
        }
    }
    private fun control(label: String, color: Int) = Button(host).apply {
        text=label; textSize=16f; setTextColor(if(color==dark) Color.WHITE else dark)
        typeface=Typeface.DEFAULT_BOLD; background=pill(color); minHeight=dp(48)
        setPadding(dp(18),0,dp(18),0)
    }
    private val shutter = control(if(selfie)"사진 찍기" else "낱말 포착",aqua)

    init {
        setBackgroundColor(dark);isClickable=true;keepScreenOn=true
        addView(preview,LayoutParams(-1,-1));addView(ring,LayoutParams(-1,-1))
        addView(hint,LayoutParams(-2,-2,Gravity.TOP or Gravity.CENTER_HORIZONTAL).apply {
            setMargins(dp(12),dp(14),dp(12),0)
        })
        val row = LinearLayout(host).apply {
            addView(control("닫기",dark).apply { setOnClickListener { host.returnPortrait(ticket,null);host.closeCamera() } })
            addView(shutter,LinearLayout.LayoutParams(-2,dp(48)).apply { marginStart=dp(10) })
        }
        addView(row,LayoutParams(-2,-2,Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL).apply {bottomMargin=dp(16)})
        preview.setOnTouchListener { v,event ->
            if (event.action == MotionEvent.ACTION_UP) {
                v.performClick()
                val point = preview.meteringPointFactory.createPoint(event.x,event.y)
                camera?.cameraControl?.startFocusAndMetering(FocusMeteringAction.Builder(point).build())
                clearTarget()
            }
            true
        }
        preview.addOnLayoutChangeListener { _,l,t,r,b,ol,ot,or,ob ->
            if (r-l!=or-ol || b-t!=ob-ot) clearTarget()
        }
        shutter.setOnClickListener { shoot() }
        shutter.isEnabled=false
    }

    private fun radius(w:Int,h:Int) = (minOf(w,h)*0.366f).roundToInt()
    private fun now() = SystemClock.elapsedRealtime()
    private fun clearTarget() {
        generation++
        gate.reset()
        current=null
        shutter.isEnabled=selfie && !busy
        ring.invalidate()
        hint.text=if(selfie)"얼굴을 원 안에 맞춰 주세요" else "낱말을 원 가운데 맞춰 주세요"
    }
    fun start() {
        val future=ProcessCameraProvider.getInstance(host)
        future.addListener({
            if (!scope.isActive) return@addListener
            try {
                val p=future.get()
                provider=p
                val lens=if(selfie && p.hasCamera(CameraSelector.DEFAULT_FRONT_CAMERA))
                    CameraSelector.DEFAULT_FRONT_CAMERA else CameraSelector.DEFAULT_BACK_CAMERA
                val stream=Preview.Builder().build()
                stream.setSurfaceProvider(preview.surfaceProvider)
                source=stream
                camera=p.bindToLifecycle(host,lens,stream)
                scope.launch {
                    host.repeatOnLifecycle(Lifecycle.State.RESUMED) {
                        clearTarget()
                        if(selfie) return@repeatOnLifecycle
                        while(isActive) {
                            if(!busy && preview.previewStreamState.value==PreviewView.StreamState.STREAMING) {
                                try { scan() } catch(e:CancellationException) { throw e }
                                catch(_:Exception) { clearTarget();hint.text="글자가 또렷하게 보이도록 화면을 톡 눌러 주세요";delay(600) }
                            }
                            delay(210)
                        }
                    }
                }
            } catch(_:Exception) {
                host.toast("카메라를 열 수 없어요. 사진을 선택해 주세요.")
                host.returnPortrait(ticket,null)
                host.closeCamera()
            }
        },ContextCompat.getMainExecutor(host))
    }

    private suspend fun scan() {
        val token=generation
        val picture=preview.bitmap ?: return
        val sample=withContext(Dispatchers.Default) {
            val ratio = minOf(1.0,1440.0/maxOf(picture.width,picture.height))
            if (ratio==1.0) picture else Bitmap.createScaledBitmap(picture,
                (picture.width*ratio).roundToInt(),(picture.height*ratio).roundToInt(),true)
        }
        val data=reader.frame(sample,radius(sample.width,sample.height))
        if (token!=generation || busy) return
        val encoded=host.call("window.LensApp?.read($data)")
        if (token!=generation || busy) return
        val hit = if(encoded.startsWith("{")) JSONObject(encoded) else null
        val id = hit?.optString("id")
        val before = current?.optString("id")
        val ready = gate.offer(id,now())
        current = if(ready) hit else null
        shutter.isEnabled=ready
        ring.invalidate()
        when {
            hit==null -> { hint.setTextColor(Color.WHITE); hint.text="글자를 가운데 놓고 톡 눌러 초점을 맞춰요" }
            ready -> {
                val text=hit.getString("text")
                val title=SpannableString("$text　·　포착!")
                val marks=hit.optJSONArray("marks")
                if(marks!=null)for(i in 0 until marks.length()){
                    val mark=marks.getJSONObject(i)
                    val index=mark.getInt("i")
                    val color=Color.parseColor(mark.getString("c"))
                    if(index in text.indices)title.setSpan(ForegroundColorSpan(color),index,index+1,0)
                }
                hint.text=title
                if (before!=id) {
                    if(haptic) shutter.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY)
                    if(motion) hint.animate().alpha(.8f).setDuration(85).withEndAction { hint.animate().alpha(1f).setDuration(110) }
                }
            }
            else -> hint.text="잠깐 그대로 있어 주세요"
        }
    }
    private fun shoot() {
        if (busy) return
        if (!selfie && !gate.ready(now())) { clearTarget();return }
        val result=current
        if(!selfie && result==null) return
        generation++
        busy=true; shutter.isEnabled=false
        scope.launch {
            try {
                if (selfie) {
                    val photo=preview.bitmap ?: error("No image")
                    val uri=reader.portrait(photo)
                    host.returnPortrait(ticket,uri)
                } else if (host.call("window.LensApp?.capture($result)") != "true") {
                    host.toast("포획 가능한 낱말을 다시 비춰 주세요.")
                    return@launch
                }
                host.closeCamera()
            } catch(e:CancellationException) { throw e }
            catch(_:Exception) { host.toast("다시 시도해 주세요.") }
            finally { if(scope.isActive){ busy=false;clearTarget() } }
        }
    }
    fun stop() {
        generation++
        scope.cancel()
        source?.let { provider?.unbind(it) }
        keepScreenOn=false
    }
}
