(function () {
  "use strict";

  const encoder = new TextEncoder();

  function bytes(text) {
    return encoder.encode(text);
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

  function referenceCode(date, subject, mobile) {
    return "UPSCMAINS_" + (subject || "UNKNOWN").toUpperCase().replace(/\s+/g, "_") + "_" + date.short + "_" + mobile;
  }

  function formatSize(size) {
    if (size < 1024) return size + " bytes";
    if (size < 1024 * 1024) return (size / 1024).toFixed(1) + " KB";
    return (size / (1024 * 1024)).toFixed(1) + " MB";
  }

  function initialize(widget) {
    const input = widget.querySelector(".answer-upload-input");
    const status = widget.querySelector(".answer-upload-status");
    const limit = widget.querySelector(".answer-upload-limit");
    const result = widget.querySelector(".answer-upload-result");
    const summary = widget.querySelector(".answer-upload-summary");
    const largeNotice = widget.querySelector(".answer-upload-large");
    const shareButton = widget.querySelector(".answer-upload-share");
    const emailButton = widget.querySelector(".answer-upload-email");
    const downloadButton = widget.querySelector(".answer-upload-download");
    const fallback = widget.querySelector(".answer-upload-fallback");
    const chatLink = widget.querySelector(".answer-upload-chat");
    let pdfFile = null;
    let pdfReference = "";
    let pdfTopic = "";
    let pdfMobile = "";
    let busy = false;
    const examId = (widget.dataset.examId || "").trim();
    const attemptId = (widget.dataset.attemptId || "").trim();
    const topicId = (widget.dataset.topicId || "").trim();
    const section = (widget.dataset.section || "").trim();
    const essayNumber = (widget.dataset.essayNumber || "").trim();

    function metadataLines(topic) {
      return [
        "Exam: UPSC Civil Services Mains - Essay Paper",
        examId ? "Exam ID: " + examId : "",
        attemptId ? "Attempt: " + attemptId : "",
        "Paper: ESSAY",
        section ? "Section: " + section : "",
        essayNumber ? "Essay: " + essayNumber : "",
        topicId ? "Topic ID: " + topicId : "",
        topic ? "Topic: " + topic : ""
      ].filter(Boolean).join("\n");
    }

    function setStatus(message) {
      status.textContent = message;
    }

    function currentTopic() {
      return (widget.dataset.topic || "").trim();
    }

    function currentMobile() {
      return (widget.dataset.mobile || "").trim();
    }

    function currentSubject() {
      return (widget.dataset.subject || "").trim();
    }

    function isValidMobile(m) {
      return /^\d{10}$/.test(m);
    }

    function updateSubmitButton() {
      const submitButton = widget.querySelector(".answer-upload-make");
      if (!submitButton) return;
      submitButton.disabled = !(widget.dataset.hasPdf === "true" && pdfMobile && isValidMobile(pdfMobile));
    }

    function canShareFile(file) {
      try {
        return Boolean(navigator.share && navigator.canShare && navigator.canShare({ files: [file] }));
      } catch (error) {
        return false;
      }
    }

    function invalidatePdf() {
      pdfFile = null;
      pdfReference = "";
      pdfTopic = "";
      widget.dataset.hasPdf = "false";
      result.hidden = true;
      largeNotice.hidden = true;
      shareButton.hidden = true;
      emailButton.hidden = true;
      fallback.hidden = true;
      updateSubmitButton();
    }

    widget.addEventListener("answer-topic-change", () => {
      if (pdfTopic !== currentTopic()) invalidatePdf();
    });

    input.addEventListener("change", () => {
      const selected = Array.from(input.files || []);
      input.value = "";
      const pdf = selected.find((f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"));
      if (!pdf) {
        setStatus("Please select a PDF file.");
        invalidatePdf();
        return;
      }
      if (pdf.size > 8 * 1024 * 1024) {
        setStatus("PDF is over 8 MB. Please use a smaller file.");
        largeNotice.hidden = false;
        largeNotice.textContent = "This PDF is over 8 MB. Try a smaller file.";
        invalidatePdf();
        return;
      }
      invalidatePdf();
      pdfFile = pdf;
      pdfTopic = currentTopic();
      pdfMobile = currentMobile();
      widget.dataset.hasPdf = "true";
      updateSubmitButton();
      summary.textContent = "PDF selected: " + pdf.name + " (" + formatSize(pdf.size) + ").";
      setStatus("PDF ready to submit.");
    });

    const submitButton = widget.querySelector(".answer-upload-make");
    const mobileStatus = document.querySelector(".mobile-status");
    submitButton.addEventListener("click", async () => {
      if (!pdfFile || busy) return;
      const mobile = currentMobile();
      if (!mobile || !isValidMobile(mobile)) {
        setStatus("Please enter and save a valid 10-digit mobile number before submitting.");
        if (mobileStatus) {
          mobileStatus.textContent = "Please enter a valid 10-digit mobile number.";
          mobileStatus.style.color = "red";
        }
        return;
      }
      pdfMobile = mobile;
      busy = true;
      submitButton.disabled = true;
      setStatus("Submitting.");
      const date = dateParts(new Date());
      pdfReference = referenceCode(date, currentSubject(), mobile);
      summary.textContent = "Submitted. Reference code: " + pdfReference + ". File: " + pdfFile.name + " (" + formatSize(pdfFile.size) + ").\n" + metadataLines(pdfTopic);
      const shareable = canShareFile(pdfFile);
      shareButton.hidden = !shareable;
      emailButton.hidden = false;
      fallback.hidden = shareable;
      const message = "Mains answer for review. Ref " + pdfReference + ".\n" + metadataLines(pdfTopic) + "\nI will attach the PDF.";
      chatLink.href = "https://wa.me/918384849799?text=" + encodeURIComponent(message);
      result.hidden = false;
      setStatus("Submitted. You can now share via WhatsApp or Email.");
      busy = false;
    });

    downloadButton.addEventListener("click", () => {
      if (!pdfFile) return;
      const url = URL.createObjectURL(pdfFile);
      const link = document.createElement("a");
      link.href = url;
      link.download = pdfFile.name;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    const detailsButton = widget.querySelector(".answer-upload-details");
    if (detailsButton) {
      detailsButton.addEventListener("click", () => {
        if (!pdfFile) return;
        const payload = {
          reference: pdfReference,
          examId: examId,
          attemptId: attemptId,
          paper: "ESSAY",
          section: section,
          essayNumber: essayNumber,
          topicId: topicId,
          topic: pdfTopic,
          mobile: pdfMobile,
          fileName: pdfFile.name,
          fileSize: pdfFile.size,
          downloadedAt: new Date().toISOString()
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "answer-details-" + (pdfReference || "upload") + ".json";
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        setStatus("Answer details downloaded.");
      });
    }

    shareButton.addEventListener("click", async () => {
      if (!pdfFile) return;
      if (canShareFile(pdfFile) && navigator.share) {
        try {
          await navigator.share({
            files: [pdfFile],
            text: "Mains answer for review. Ref " + pdfReference + ".\n" + metadataLines(pdfTopic)
          });
          setStatus("Sharing complete.");
        } catch (error) {
          if (!error || error.name !== "AbortError") {
            setStatus("Could not open sharing. Download the PDF and attach it in WhatsApp to +91 83848 49799.");
            fallback.hidden = false;
          }
        }
      } else {
        fallback.hidden = false;
      }
    });

    emailButton.addEventListener("click", () => {
      if (!pdfFile) return;
      const subject = encodeURIComponent("Mains answer for review - Ref " + pdfReference);
      const body = encodeURIComponent("Mains answer for review.\nReference: " + pdfReference + "\n" + metadataLines(pdfTopic) + "\n\nThe PDF is attached.");
      location.href = "mailto:wisdomroots@outlook.com?subject=" + subject + "&body=" + body;
      setStatus("Email client opened. Attach the PDF and send to wisdomroots@outlook.com.");
    });

    result.hidden = true;
  }

  document.querySelectorAll(".answer-upload").forEach(initialize);

  (function () {
    const input = document.getElementById("mobile-number");
    const button = document.querySelector(".answer-upload-set-mobile");
    const status = document.querySelector(".mobile-status");
    if (!input || !button) return;
    let mobile = "";
    function apply() {
      document.querySelectorAll(".answer-upload").forEach(function (widget) {
        widget.dataset.mobile = mobile;
        const submit = widget.querySelector(".answer-upload-make");
        if (submit) submit.disabled = !(widget.dataset.hasPdf === "true" && mobile && /^\d{10}$/.test(mobile));
      });
    }
    button.addEventListener("click", function () {
      const m = input.value.trim();
      if (!/^\d{10}$/.test(m)) {
        if (status) {
          status.textContent = "Please enter a valid 10-digit mobile number.";
          status.style.color = "red";
        }
        mobile = "";
        apply();
        return;
      }
      mobile = m;
      input.value = m;
      apply();
      if (status) {
        status.textContent = "Mobile number saved. You can now submit your answers.";
        status.style.color = "green";
      }
    });
    apply();
  })();

  function initializeEssayGenerator(panel) {
    const endpoint = panel.dataset.endpoint;
    const button = panel.querySelector(".essay-mock-generate");
    const status = panel.querySelector(".essay-mock-status");
    const results = panel.querySelector(".essay-mock-results");
    const sectionA = panel.querySelector(".essay-mock-section-a");
    const sectionB = panel.querySelector(".essay-mock-section-b");
    const upload = document.querySelector(".answer-upload[data-topic-required='true']");
    if (!endpoint || !button || !status || !results || !sectionA || !sectionB || !upload) {
      throw new Error("The essay topic generator is missing required page elements.");
    }
    const uploadTopic = upload.querySelector(".answer-upload-topic");
    const uploadStatus = upload.querySelector(".answer-upload-status");
    const input = upload.querySelector(".answer-upload-input");

    function parseTopics(text) {
      const first = text.indexOf("{");
      const last = text.lastIndexOf("}");
      if (first < 0 || last <= first) throw new Error("The AI returned an unexpected format. Try again.");
      let data;
      try {
        data = JSON.parse(text.slice(first, last + 1));
      } catch (error) {
        throw new Error("The AI returned an unexpected format. Try again.");
      }
      const topicsA = data.sectionA || data.section_a || data["Section A"];
      const topicsB = data.sectionB || data.section_b || data["Section B"];
      function validate(topics) {
        if (!Array.isArray(topics) || topics.length !== 4 ||
            topics.some((topic) => typeof topic !== "string" || !topic.trim() || topic.trim().length > 240)) {
          throw new Error("The AI did not return four usable topics for each section. Try again.");
        }
        return topics.map((topic) => topic.trim());
      }
      return { sectionA: validate(topicsA), sectionB: validate(topicsB) };
    }

    function selectTopic(topic) {
      upload.dataset.topic = topic;
      uploadTopic.textContent = "Selected topic: " + topic;
      upload.dispatchEvent(new Event("answer-topic-change"));
      status.textContent = "Topic selected. Add your PDF below to submit.";
      uploadStatus.textContent = "Topic selected. Add your PDF to submit.";
      upload.scrollIntoView({ block: "start" });
      input.focus();
    }

    function renderTopics(list, topics) {
      list.replaceChildren();
      topics.forEach((topic) => {
        const item = document.createElement("li");
        item.className = "essay-mock-topic";
        const title = document.createElement("p");
        title.textContent = topic;
        const useButton = document.createElement("button");
        useButton.type = "button";
        useButton.className = "btn ghost essay-mock-select";
        useButton.textContent = "Use this topic";
        useButton.setAttribute("aria-label", "Use essay topic: " + topic);
        useButton.addEventListener("click", () => selectTopic(topic));
        item.append(title, useButton);
        list.append(item);
      });
    }

    button.addEventListener("click", async () => {
      button.disabled = true;
      results.hidden = true;
      upload.dataset.topic = "";
      uploadTopic.textContent = "Selected topic: None";
      upload.dispatchEvent(new Event("answer-topic-change"));
      status.textContent = "Generating eight mock topics. This may take a little while.";
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 90000);
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "auto",
            prompt: "Create exactly eight original, concise mock essay topics for UPSC Civil Services Mains Essay practice. Provide four topics for Section A and four for Section B. Make them broad, balanced and suitable for an essay; cover varied social, economic, governance, ethical, science and environment themes. Do not copy past papers, use quotations, invent facts, or claim these are official or past UPSC topics. Return only valid JSON with this exact shape: {\"sectionA\":[\"topic 1\",\"topic 2\",\"topic 3\",\"topic 4\"],\"sectionB\":[\"topic 1\",\"topic 2\",\"topic 3\",\"topic 4\"]}.",
            max_tokens: 1100,
            stream: false
          }),
          signal: controller.signal
        });
        if (!response.ok) throw new Error("The AI service returned status " + response.status + ".");
        const data = await response.json();
        if (!data || typeof data.response !== "string") {
          throw new Error("The AI service returned an unexpected response. Try again.");
        }
        const topics = parseTopics(data.response);
        renderTopics(sectionA, topics.sectionA);
        renderTopics(sectionB, topics.sectionB);
        results.hidden = false;
        status.textContent = "Eight AI-generated mock topics are ready. Choose one to write.";
      } catch (error) {
        const message = error && error.name === "AbortError"
          ? "The request timed out. Try again."
          : (error && error.message) || "Could not generate topics. Try again.";
        status.textContent = "Could not generate topics: " + message;
      } finally {
        window.clearTimeout(timeout);
        button.disabled = false;
      }
    });
  }

  const essayGenerator = document.querySelector("[data-essay-mock]");
  if (essayGenerator) initializeEssayGenerator(essayGenerator);
}());
