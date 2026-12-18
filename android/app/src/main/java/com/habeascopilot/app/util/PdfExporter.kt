package com.habeascopilot.app.util

import android.content.Context
import android.content.Intent
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import androidx.core.content.FileProvider
import java.io.File
import java.io.FileOutputStream

/**
 * Creates a simple text PDF in the app cache and opens the Android share sheet.
 */
fun shareTextAsPdf(context: Context, title: String, fileName: String, content: String) {
    val dir = File(context.cacheDir, "exports").apply { mkdirs() }
    val safeName = fileName.replace(Regex("[^A-Za-z0-9._-]"), "_").take(60).ifBlank { "document" }
    val file = File(dir, if (safeName.endsWith(".pdf", true)) safeName else "$safeName.pdf")

    val pageWidth = 595
    val pageHeight = 842
    val margin = 40f
    val maxWidth = pageWidth - margin * 2
    val titlePaint = Paint().apply {
        isAntiAlias = true
        color = android.graphics.Color.BLACK
        textSize = 16f
        typeface = Typeface.create(Typeface.SERIF, Typeface.BOLD)
    }
    val bodyPaint = Paint().apply {
        isAntiAlias = true
        color = android.graphics.Color.BLACK
        textSize = 11f
        typeface = Typeface.SERIF
    }
    val lineHeight = 15f

    val wrapped = mutableListOf<String>()
    content.replace("\r\n", "\n").split("\n").forEach { raw ->
        val line = raw.trimEnd()
        if (line.isEmpty()) {
            wrapped.add("")
        } else {
            var remaining = line
            while (remaining.isNotEmpty()) {
                val count = bodyPaint.breakText(remaining, true, maxWidth, null)
                if (count <= 0) break
                wrapped.add(remaining.substring(0, count))
                remaining = remaining.substring(count)
            }
        }
    }

    val doc = PdfDocument()
    try {
        var pageNumber = 1
        var page = doc.startPage(PdfDocument.PageInfo.Builder(pageWidth, pageHeight, pageNumber).create())
        var canvas = page.canvas
        canvas.drawText(title.take(80), margin, margin + 16f, titlePaint)
        var y = margin + 42f
        for (line in wrapped) {
            if (y > pageHeight - margin) {
                doc.finishPage(page)
                pageNumber += 1
                page = doc.startPage(PdfDocument.PageInfo.Builder(pageWidth, pageHeight, pageNumber).create())
                canvas = page.canvas
                y = margin + 16f
            }
            if (line.isNotEmpty()) canvas.drawText(line, margin, y, bodyPaint)
            y += lineHeight
        }
        doc.finishPage(page)
        FileOutputStream(file).use { out -> doc.writeTo(out) }
    } finally {
        doc.close()
    }

    val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
    val intent = Intent(Intent.ACTION_SEND).apply {
        type = "application/pdf"
        putExtra(Intent.EXTRA_STREAM, uri)
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }
    context.startActivity(Intent.createChooser(intent, "Share PDF"))
}
