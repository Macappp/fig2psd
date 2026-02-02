const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput') as HTMLInputElement;
const statusEl = document.getElementById('status') as HTMLElement;
const serverUrlInput = document.getElementById('serverUrl') as HTMLInputElement;
const debugConsole = document.getElementById('debug-console');

let isProcessing = false;

// ---------------- UI Helpers ----------------

function log(msg: string) {
    console.log(msg);
    // Forward to Figma console
    parent.postMessage({ pluginMessage: { type: 'log', message: msg } }, '*');

    if (debugConsole) {
        const div = document.createElement('div');
        div.textContent = `[${new Date().toLocaleTimeString()}] ${msg}`;
        debugConsole.appendChild(div);
        debugConsole.scrollTop = debugConsole.scrollHeight;
    }
}

function setStatus(
    text: string,
    type: 'neutral' | 'processing' | 'success' | 'error' = 'neutral'
) {
    statusEl.textContent = text;
    statusEl.className = 'status-badge visible ' + type;
    log(`Status: ${text}`);
}

log("=== F2PS UI LOADED (Server Mode) ===");

// ---------------- File Logic ----------------

function handleFile(file: File) {
    if (!file.name.endsWith('.fig')) {
        setStatus("Please upload a .fig file", "error");
        return;
    }

    if (isProcessing) {
        log("Ignored file drop (already processing)");
        return;
    }

    const serverUrl = serverUrlInput.value.trim();
    if (!serverUrl) {
        setStatus("Please enter server URL", "error");
        return;
    }

    isProcessing = true;
    setStatus("Uploading to server...", "processing");
    log(`File: ${file.name} (${file.size} bytes)`);
    log(`Server: ${serverUrl}`);

    uploadToServer(file, serverUrl);
}

// ---------------- Upload to Server ----------------

async function uploadToServer(file: File, serverUrl: string) {
    try {
        const formData = new FormData();
        formData.append('file', file);

        log("Sending file to server...");
        const response = await fetch(`${serverUrl}/convert`, {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            throw new Error(errorData.error || `Server returned ${response.status}`);
        }

        setStatus("Receiving PSD...", "processing");
        log("Server processing complete, receiving file...");

        const blob = await response.blob();
        log(`Received PSD (${blob.size} bytes)`);

        // Download the file
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = file.name.replace('.fig', '.psd');
        link.click();
        URL.revokeObjectURL(url);

        setStatus("Conversion Complete!", "success");
        log("✓ PSD downloaded successfully");

        parent.postMessage(
            { pluginMessage: { type: 'notification', message: 'Conversion successful!' } },
            '*'
        );

        setTimeout(() => {
            setStatus("Ready for next file", "neutral");
            isProcessing = false;
        }, 2000);

    } catch (error: any) {
        console.error('Upload error:', error);
        log(`ERROR: ${error.message || String(error)}`);
        setStatus(`Error: ${error.message || 'Unknown error'}`, "error");
        isProcessing = false;

        parent.postMessage(
            { pluginMessage: { type: 'notification', message: `Error: ${error.message || 'Unknown error'}` } },
            '*'
        );
    }
}

// ---------------- Event Listeners ----------------

fileInput.addEventListener('change', (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file) handleFile(file);
});

dropZone?.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
});

dropZone?.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-over');
});

dropZone?.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    if (e.dataTransfer && e.dataTransfer.files.length > 0) {
        handleFile(e.dataTransfer.files[0]);
    }
});

log("Event listeners registered");
