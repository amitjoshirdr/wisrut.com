(function () {
  "use strict";

  const MAX_PAGES = 12;
  const MAX_SIDE = 1600;
  const encoder = new TextEncoder();

  function bytes(text) {
    return encoder.encode(text);
  }

  function joinBytes(parts) {
    const length = parts.reduce((total, part) => total + part.byteLength, 0);
    const joined = new Uint8Array(length);
    let position = 0;
    parts.forEach((part) => {
      joined.set(part, position);
      position += part.byteLength;
    });
    return joined;
  }

  function dateParts(date) {
    const year = String(date.getFullYear());
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return {
      short: year.slice(-2) + month + day,
      full: year + "-" + month + "-" + day
    };
  }

  function referenceCode(date) {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let suffix = "";
    for (let i = 0; i < 4; i += 1) {
      suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    return "ESS-" + date.short + "-" + suffix;
  }

  function formatSize(size) {
    if (size < 1024) return size + " bytes";
    if (size < 1024 * 1024) return (size / 1024).toFixed(1) + " KB";
    return (size / (1024 * 1024)).toFixed(1) + " MB";
  }

  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(url);
        resolve(image);
      };
      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("A selected photo could not be opened."));
      };
      image.src = url;
    });
  }

  async function photoToJpeg(file) {
    let bitmap = null;
    let image = null;
    let canvas = null;
    let width;
    let height;
    let source;
    try {
      if (typeof createImageBitmap === "function") {
        try {
          bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
        } catch (error) {
          bitmap = null;
        }
      }
      if (bitmap) {
        source = bitmap;
        width = bitmap.width;
        height = bitmap.height;
      } else {
        image = await loadImage(file);
        source = image;
        width = image.naturalWidth;
        height = image.naturalHeight;
      }
      if (!width || !height) throw new Error("A selected photo has no usable image size.");
      const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
      const outputWidth = Math.max(1, Math.round(width * scale));
      const outputHeight = Math.max(1, Math.round(height * scale));
      canvas = document.createElement("canvas");
      canvas.width = outputWidth;
      canvas.height = outputHeight;
      const context = canvas.getContext("2d", { alpha: false });
      if (!context) throw new Error("This browser could not prepare a photo for the PDF.");
      context.drawImage(source, 0, 0, outputWidth, outputHeight);
      const jpeg = await new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error("This browser could not convert a photo to JPEG."));
        }, "image/jpeg", 0.7);
      });
      return {
        data: new Uint8Array(await jpeg.arrayBuffer()),
        width: outputWidth,
        height: outputHeight
      };
    } finally {
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
      if (bitmap) bitmap.close();
      if (image) image.src = "data:,";
    }
  }

  function pdfObject(objectNumber, content) {
    return bytes(objectNumber + " 0 obj\n" + content + "\nendobj\n");
  }

  function streamObject(objectNumber, dictionary, streamBytes) {
    return joinBytes([
      bytes(objectNumber + " 0 obj\n" + dictionary + "\nstream\n"),
      streamBytes,
      bytes("\nendstream\nendobj\n")
    ]);
  }

  async function makePdf(pages, code, date) {
    const photos = [];
    for (const page of pages) {
      photos.push(await photoToJpeg(page.file));
    }

    const count = photos.length;
    const fontId = 3 + count * 3;
    const objects = [];
    objects[1] = pdfObject(1, "<< /Type /Catalog /Pages 2 0 R >>");
    const pageIds = photos.map((photo, index) => 3 + index * 3);
    objects[2] = pdfObject(2, "<< /Type /Pages /Kids [" +
      pageIds.map((id) => id + " 0 R").join(" ") +
      "] /Count " + count + " >>");

    photos.forEach((photo, index) => {
      const pageId = pageIds[index];
      const contentId = pageId + 1;
      const imageId = pageId + 2;
      const imageName = "Im" + (index + 1);
      const maxWidth = 559;
      const maxHeight = 806;
      const scale = Math.min(maxWidth / photo.width, maxHeight / photo.height);
      const imageWidth = photo.width * scale;
      const imageHeight = photo.height * scale;
      const x = 18 + (maxWidth - imageWidth) / 2;
      const y = 18 + (maxHeight - imageHeight) / 2;
      const heading = "Wisrut ref " + code + " - page " + (index + 1) +
        " of " + count + " - " + date;
      const content = "BT /F1 8 Tf 18 828 Td (" + heading + ") Tj ET\n" +
        "q " + imageWidth.toFixed(3) + " 0 0 " + imageHeight.toFixed(3) +
        " " + x.toFixed(3) + " " + y.toFixed(3) + " cm /" + imageName + " Do Q\n";
      objects[pageId] = pdfObject(pageId,
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] " +
        "/Resources << /Font << /F1 " + fontId + " 0 R >> /XObject << /" +
        imageName + " " + imageId + " 0 R >> >> /Contents " + contentId + " 0 R >>");
      objects[contentId] = streamObject(contentId,
        "<< /Length " + bytes(content).byteLength + " >>", bytes(content));
      objects[imageId] = streamObject(imageId,
        "<< /Type /XObject /Subtype /Image /Width " + photo.width +
        " /Height " + photo.height +
        " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " +
        photo.data.byteLength + " >>", photo.data);
    });
    objects[fontId] = pdfObject(fontId, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");

    const chunks = [bytes("%PDF-1.4\n")];
    const offsets = [0];
    let offset = chunks[0].byteLength;
    for (let id = 1; id <= fontId; id += 1) {
      offsets[id] = offset;
      chunks.push(objects[id]);
      offset += objects[id].byteLength;
    }
    const xrefOffset = offset;
    let xref = "xref\n0 " + (fontId + 1) + "\n0000000000 65535 f \n";
    for (let id = 1; id <= fontId; id += 1) {
      xref += String(offsets[id]).padStart(10, "0") + " 00000 n \n";
    }
    xref += "trailer\n<< /Size " + (fontId + 1) + " /Root 1 0 R >>\n";
    xref += "startxref\n" + xrefOffset + "\n%%EOF\n";
    chunks.push(bytes(xref));
    return new Blob(chunks, { type: "application/pdf" });
  }

  function initialize(widget) {
    const input = widget.querySelector(".answer-upload-input");
    const list = widget.querySelector(".answer-upload-pages");
    const makeButton = widget.querySelector(".answer-upload-make");
    const status = widget.querySelector(".answer-upload-status");
    const limit = widget.querySelector(".answer-upload-limit");
    const result = widget.querySelector(".answer-upload-result");
    const summary = widget.querySelector(".answer-upload-summary");
    const largeNotice = widget.querySelector(".answer-upload-large");
    const shareButton = widget.querySelector(".answer-upload-share");
    const downloadButton = widget.querySelector(".answer-upload-download");
    const fallback = widget.querySelector(".answer-upload-fallback");
    const chatLink = widget.querySelector(".answer-upload-chat");
    const pages = [];
    const topic = widget.dataset.topic || "";
    let pdfBlob = null;
    let pdfFile = null;
    let pdfReference = "";
    let busy = false;

    function setStatus(message) {
      status.textContent = message;
    }

    function canShareFile(file) {
      try {
        return Boolean(navigator.share && navigator.canShare && navigator.canShare({ files: [file] }));
      } catch (error) {
        return false;
      }
    }

    function invalidatePdf() {
      pdfBlob = null;
      pdfFile = null;
      pdfReference = "";
      result.hidden = true;
      largeNotice.hidden = true;
    }

    function renderPages() {
      list.replaceChildren();
      pages.forEach((page, index) => {
        const item = document.createElement("li");
        item.className = "answer-upload-page";
        const thumbnail = document.createElement("img");
        thumbnail.src = page.url;
        thumbnail.alt = "Page " + (index + 1) + " preview";
        const label = document.createElement("p");
        label.textContent = "Page " + (index + 1);
        const actions = document.createElement("div");
        actions.className = "answer-upload-page-actions";
        const up = document.createElement("button");
        up.type = "button";
        up.textContent = "Move up";
        up.disabled = index === 0;
        up.addEventListener("click", () => {
          pages.splice(index - 1, 0, pages.splice(index, 1)[0]);
          invalidatePdf();
          renderPages();
          setStatus("Page order changed. Make the PDF again.");
        });
        const down = document.createElement("button");
        down.type = "button";
        down.textContent = "Move down";
        down.disabled = index === pages.length - 1;
        down.addEventListener("click", () => {
          pages.splice(index + 1, 0, pages.splice(index, 1)[0]);
          invalidatePdf();
          renderPages();
          setStatus("Page order changed. Make the PDF again.");
        });
        const remove = document.createElement("button");
        remove.type = "button";
        remove.textContent = "Remove";
        remove.addEventListener("click", () => {
          URL.revokeObjectURL(page.url);
          pages.splice(index, 1);
          invalidatePdf();
          renderPages();
          setStatus("Page removed.");
        });
        actions.append(up, down, remove);
        item.append(thumbnail, label, actions);
        list.append(item);
      });
      makeButton.disabled = pages.length === 0 || busy;
    }

    input.addEventListener("change", () => {
      const selected = Array.from(input.files || []);
      input.value = "";
      const available = Math.max(0, MAX_PAGES - pages.length);
      selected.slice(0, available).forEach((file) => {
        pages.push({ file: file, url: URL.createObjectURL(file) });
      });
      limit.textContent = selected.length > available
        ? "A maximum of 12 pages is allowed. Some selected photos were not added."
        : "";
      if (selected.length > 0) {
        invalidatePdf();
        renderPages();
        if (!limit.textContent) setStatus("Photos added.");
      }
    });

    makeButton.addEventListener("click", async () => {
      if (!pages.length || busy) return;
      busy = true;
      makeButton.disabled = true;
      setStatus("Making the PDF on this device.");
      invalidatePdf();
      try {
        const date = dateParts(new Date());
        const code = referenceCode(date);
        pdfBlob = await makePdf(pages, code, date.full);
        pdfFile = new File([pdfBlob], "Wisrut-" + code + ".pdf", { type: "application/pdf" });
        pdfReference = code;
        summary.textContent = pages.length + " pages. File size: " + formatSize(pdfBlob.size) +
          ". Reference code: " + code + ".";
        largeNotice.hidden = pdfBlob.size <= 8 * 1024 * 1024;
        largeNotice.textContent = "This PDF is over 8 MB. Try taking fewer or clearer photos.";
        const shareable = canShareFile(pdfFile);
        shareButton.hidden = !shareable;
        fallback.hidden = shareable;
        const message = "Essay answer for review. Ref " + code + ". Topic: " + topic +
          ". I will attach the PDF.";
        chatLink.href = "https://wa.me/918384849799?text=" + encodeURIComponent(message);
        result.hidden = false;
        setStatus("PDF ready.");
      } catch (error) {
        invalidatePdf();
        setStatus("Could not make the PDF: " + (error && error.message ? error.message : "Please try another photo."));
      } finally {
        busy = false;
        makeButton.disabled = pages.length === 0;
      }
    });

    downloadButton.addEventListener("click", () => {
      if (!pdfBlob || !pdfFile) return;
      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = pdfFile.name;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    shareButton.addEventListener("click", async () => {
      if (!pdfFile) return;
      if (!canShareFile(pdfFile) || !navigator.share) {
        shareButton.hidden = true;
        fallback.hidden = false;
        return;
      }
      try {
        await navigator.share({
          files: [pdfFile],
          text: "Essay answer for review. Ref " + pdfReference + ". Topic: " + topic
        });
        setStatus("Sharing complete.");
      } catch (error) {
        if (!error || error.name !== "AbortError") {
          setStatus("Could not open sharing. Download the PDF and attach it in WhatsApp.");
          fallback.hidden = false;
        }
      }
    });

    renderPages();
  }

  document.querySelectorAll(".answer-upload").forEach(initialize);
}());
