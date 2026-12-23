package net.bichum.lens

import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.content.ContentResolver
import android.net.Uri
import android.util.Base64
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.korean.KoreanTextRecognizerOptions
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.text.Normalizer
import kotlin.math.roundToInt

internal class LocalReader : AutoCloseable {
    private val engine = TextRecognition.getClient(KoreanTextRecognizerOptions.Builder().build())

    // ImageDecoder applies EXIF orientation and scales before allocating the bitmap.
    suspend fun decode(resolver: ContentResolver, uri: Uri, side: Int): Bitmap = withContext(Dispatchers.IO) {
        require(uri.scheme == ContentResolver.SCHEME_CONTENT)
        ImageDecoder.decodeBitmap(ImageDecoder.createSource(resolver,uri)) { decoder, info, _ ->
            val w = info.size.width
            val h = info.size.height
            require(w > 0 && h > 0 && w.toLong()*h <= 160_000_000)
            val scale = minOf(1.0, side.toDouble()/maxOf(w,h))
            decoder.setTargetSize(maxOf(1,(w*scale).roundToInt()),maxOf(1,(h*scale).roundToInt()))
            decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
        }
    }

    suspend fun portrait(bitmap: Bitmap) = withContext(Dispatchers.Default) {
        val edge = minOf(bitmap.width,bitmap.height)
        val square = Bitmap.createBitmap(bitmap,(bitmap.width-edge)/2,(bitmap.height-edge)/2,edge,edge)
        val reduced = Bitmap.createScaledBitmap(square,384,384,true)
        val bytes = ByteArrayOutputStream()
        for (quality in listOf(88,75,55)) {
            bytes.reset()
            check(reduced.compress(Bitmap.CompressFormat.JPEG,quality,bytes))
            if (bytes.size() < 174000) break
        }
        require(bytes.size() < 174000)
        "data:image/jpeg;base64," + Base64.encodeToString(bytes.toByteArray(),Base64.NO_WRAP)
    }

    suspend fun frame(image: Bitmap, radius: Int): JSONObject = withContext(Dispatchers.Default) {
        val result = engine.process(InputImage.fromBitmap(image,0)).await()
        val lines = JSONArray()
        var remaining = 320000
        for (block in result.textBlocks) for (line in block.lines) {
            if (lines.length() >= 180) break
            val row = JSONArray()
            for (element in line.elements.take(120)) {
                val text = Normalizer.normalize(element.text.trim(),Normalizer.Form.NFC)
                val r = element.boundingBox ?: continue
                if (text.isBlank() || text.length > 180 || r.isEmpty ||
                    r.left < 0 || r.top < 0 || r.right > image.width || r.bottom > image.height) continue
                val item = JSONArray().put(text).put(r.left).put(r.top).put(r.right).put(r.bottom)
                val area = r.width()*r.height()
                if (area <= remaining && text.length in 2..48 && r.height() in 8..256 && r.width()<=1600) {
                    remaining -= area
                    val pixels = IntArray(area)
                    image.getPixels(pixels,0,r.width(),r.left,r.top,r.width(),r.height())
                    LensInk.edges(text,pixels,r.width(),r.height(),r.left)?.let { item.put(JSONArray(it)) }
                }
                row.put(item)
            }
            if (row.length()>0) lines.put(row)
        }
        JSONObject().put("width",image.width).put("height",image.height).put("radius",radius).put("lines",lines)
    }

    override fun close() = engine.close()
}
