// Obter a URL da aba ativa
const getCurrentTabUrl = async () => {
  const [tab] = await chrome.tabs.query({active: true, lastFocusedWindow: true});
  return tab.url;
};

// Verificar se a URL é do YouTube (vídeos normais ou shorts)
const isYouTubeVideo = (url) => {
  return url && (url.includes("youtube.com/watch") || url.includes("youtube.com/shorts"));
};

// Elementos do DOM
const downloadBtn = document.getElementById("downloadBtn");
const statusMessage = document.getElementById("statusMessage");
const formatsContainer = document.getElementById("formatsContainer");
const formatsTableBody = document.getElementById("formatsTableBody");
const loadingSpinner = document.getElementById("loadingSpinner");

// Cache para armazenar formatos carregados
let formatsCache = {};
let currentVideoUrl = null;

// Inicializar o estado do botão
async function initializeButton() {
  const currentUrl = await getCurrentTabUrl();
  currentVideoUrl = currentUrl;
  const isYoutube = isYouTubeVideo(currentUrl);
  
  downloadBtn.disabled = !isYoutube;
  
  if (!isYoutube) {
    showStatus("Esta extensão só funciona em vídeos do YouTube", "error");
  } else {
    // Carregar formatos disponíveis (com session storage)
    loadFormats(currentUrl);
  }
}

// Mostrar mensagem de status
function showStatus(message, type = "info") {
  statusMessage.textContent = message;
  statusMessage.className = type;
  statusMessage.style.display = "block";
}

// Fazer o download do áudio
async function handleDownloadClick() {
  const currentUrl = await getCurrentTabUrl();
  
  if (!isYouTubeVideo(currentUrl)) {
    showStatus("Erro: Não está em uma página do YouTube", "error");
    return;
  }

  downloadBtn.disabled = true;
  showStatus("Processando...", "info");

  try {
    const response = await fetch(DOWNLOAD_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url: currentUrl }),
    });

    // Verificar se houve erro 5xx
    if (response.status >= 500 && response.status < 600) {
      const errorText = await response.text();
      console.error(`Erro do servidor (${response.status}):`, errorText);
      showStatus("Erro ao processar o vídeo. Tente novamente mais tarde.", "error");
      return;
    }

    if (!response.ok) {
      throw new Error(`Erro: ${response.statusText}`);
    }

    // Criar blob do arquivo de áudio
    const blob = await response.blob();
    
    // Criar URL do blob
    const blobUrl = URL.createObjectURL(blob);
    
    // Criar elemento de link e disparar download
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = `audio_${Date.now()}.mp3`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
    
    showStatus("Download iniciado!", "success");
  } catch (error) {
    console.error("Erro ao fazer download:", error);
    
    // Verificar se é erro de conexão recusada
    if (error instanceof TypeError && error.message.includes("Failed to fetch")) {
      showStatus("Não foi possível se conectar ao servidor", "error");
    } else {
      showStatus(`Erro: ${error.message}`, "error");
    }
  } finally {
    downloadBtn.disabled = false;
  }
}

// Carregar formatos disponíveis
async function loadFormats(videoUrl) {
  // Gerar chave única para esta URL
  const cacheKey = `formats_${videoUrl}`;
  
  // Mostrar loading
  formatsContainer.style.display = "block";
  loadingSpinner.style.display = "block";
  
  try {
    // Verificar se temos em session storage
    const cached = await chrome.storage.session.get(cacheKey);
    
    if (cached[cacheKey]) {
      console.log("Usando formatos do cache (session storage)");
      loadingSpinner.style.display = "none";
      displayFormats(cached[cacheKey], videoUrl);
      return;
    }

    const response = await fetch(`${FORMATS_ENDPOINT}?url=${encodeURIComponent(videoUrl)}`);

    // Verificar se houve erro 5xx
    if (response.status >= 500 && response.status < 600) {
      const errorText = await response.text();
      console.error(`Erro do servidor (${response.status}):`, errorText);
      loadingSpinner.style.display = "none";
      return;
    }

    if (!response.ok) {
      throw new Error(`Erro: ${response.statusText}`);
    }

    const metadata = await response.json();
    
    // Salvar em session storage
    await chrome.storage.session.set({
      [cacheKey]: metadata.formats
    });
    
    loadingSpinner.style.display = "none";
    displayFormats(metadata.formats, videoUrl);
  } catch (error) {
    console.error("Erro ao carregar formatos:", error);
    loadingSpinner.style.display = "none";
    
    // Verificar se é erro de conexão recusada
    if (error instanceof TypeError && error.message.includes("Failed to fetch")) {
      console.error("Não foi possível se conectar ao servidor para carregar formatos");
    }
  }
}

// Exibir tabela de formatos
function displayFormats(formats, videoUrl) {
  if (!formats || formats.length === 0) {
    formatsContainer.style.display = "none";
    return;
  }

  formatsTableBody.innerHTML = "";
  
  formats.forEach((format) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${format.quality_label || "Desconhecido"}</td>
      <td>${format.filesize_label || "N/A"}</td>
    `;
    
    row.addEventListener("click", () => downloadStream(format, videoUrl));
    formatsTableBody.appendChild(row);
  });

  formatsContainer.style.display = "block";
}

// Fazer download de uma qualidade específica
async function downloadStream(format, videoUrl) {
  downloadBtn.disabled = true;
  showStatus("Iniciando download...", "info");

  try {
    const response = await fetch(DOWNLOAD_STREAM_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ 
        url: videoUrl,
        format_id: format.format_id
      }),
    });

    // Verificar se houve erro 5xx
    if (response.status >= 500 && response.status < 600) {
      const errorText = await response.text();
      console.error(`Erro do servidor (${response.status}):`, errorText);
      showStatus("Erro ao processar o download. Tente novamente mais tarde.", "error");
      downloadBtn.disabled = false;
      return;
    }

    if (!response.ok) {
      throw new Error(`Erro: ${response.statusText}`);
    }

    // Criar blob do arquivo
    const blob = await response.blob();
    
    // Criar URL do blob
    const blobUrl = URL.createObjectURL(blob);
    
    // Obter nome do arquivo do header Content-Disposition
    const contentDisposition = response.headers.get("content-disposition");
    let filename = `video_${Date.now()}`;
    
    if (contentDisposition) {
      const matches = contentDisposition.match(/filename\*=UTF-8''([\w%\-\.]+)(?:; ?|$)/i);
      if (matches && matches[1]) {
        filename = matches[1].replace(/"/g, "");
      }
    }
    
    // Criar elemento de link e disparar download
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
    
    showStatus("Download iniciado!", "success");
  } catch (error) {
    console.error("Erro ao fazer download:", error);
    
    // Verificar se é erro de conexão recusada
    if (error instanceof TypeError && error.message.includes("Failed to fetch")) {
      showStatus("Não foi possível se conectar ao servidor", "error");
    } else {
      showStatus(`Erro: ${error.message}`, "error");
    }
  } finally {
    downloadBtn.disabled = false;
  }
}

// Event listener para o botão
downloadBtn.addEventListener("click", handleDownloadClick);

// Inicializar quando a página carrega
document.addEventListener("DOMContentLoaded", initializeButton);
