# YouTube Downloader - Frontend Extension

Extensão do Chrome para baixar vídeos e áudio do YouTube diretamente do navegador.

## 🎯 Funcionalidades

- ✅ Download de áudio em formato MP3
- ✅ Seleção de qualidades de vídeo disponíveis
- ✅ Download de vídeos em diferentes resoluções
- ✅ Cache de qualidades para melhor performance
- ✅ Interface intuitiva e responsiva
- ✅ Tratamento robusto de erros
- ✅ Suporte para vídeos normais e Shorts do YouTube

## 📋 Requisitos

- Google Chrome (versão 88+)
- Backend API rodando em `http://localhost:8000`

## 🚀 Como Instalar

### Modo de Desenvolvimento

1. Clone ou acesse o repositório do projeto
2. Abra o Chrome e vá para `chrome://extensions/`
3. Ative o "Modo de desenvolvedor" (canto superior direito)
4. Clique em "Carregar extensão sem empacotar"
5. Selecione a pasta `frontend/` deste projeto
6. A extensão agora aparecerá na barra de ferramentas do Chrome

## 📁 Estrutura de Arquivos

```
frontend/
├── README.md              # Este arquivo
├── manifest.json          # Configuração da extensão
├── popup.html             # Interface do popup
├── popup.js               # Lógica principal da extensão
├── config.js              # Configurações e endpoints da API
└── contentScript.js       # Script de conteúdo (placeholder)
```

## 🔧 Configuração

### config.js

Arquivo com as variáveis de ambiente e endpoints da API:

```javascript
const API_BASE_URL = 'http://localhost:8000/api';
const DOWNLOAD_ENDPOINT = `${API_BASE_URL}/download`;
const FORMATS_ENDPOINT = `${API_BASE_URL}/formats`;
const DOWNLOAD_STREAM_ENDPOINT = `${API_BASE_URL}/download-stream`;
```

**Nota:** Se o backend estiver em outro endereço, atualize a variável `API_BASE_URL`.

## 💾 Armazenamento

A extensão usa `chrome.storage.session` para:
- Cache de qualidades disponíveis
- Melhorar performance ao abrir o popup múltiplas vezes
- Dados são mantidos durante a sessão do navegador

## 📱 Como Usar

### Baixar Áudio (MP3)

1. Abra um vídeo do YouTube
2. Clique no ícone da extensão na barra de ferramentas
3. Clique no botão **"Baixar audio"**
4. O arquivo MP3 será baixado automaticamente

### Baixar Vídeo em Qualidade Específica

1. Abra um vídeo do YouTube
2. Clique no ícone da extensão
3. Aguarde o carregamento das qualidades disponíveis
4. Na tabela "Qualidades disponíveis", clique na qualidade desejada
5. O arquivo será baixado com a resolução selecionada

## 🔌 Endpoints da API

### GET `/api/formats?url=<url>`

Retorna as qualidades disponíveis para um vídeo.

**Response:**
```json
{
  "title": "Título do vídeo",
  "uploader": "Nome do canal",
  "duration": 300,
  "duration_label": "05:00",
  "formats": [
    {
      "format_id": "18",
      "ext": "mp4",
      "height": 360,
      "filesize": 50000000,
      "quality_label": "360p",
      "filesize_label": "50 MB"
    },
    ...
  ]
}
```

### POST `/api/download`

Faz download do áudio em MP3.

**Request:**
```json
{
  "url": "https://youtube.com/watch?v=..."
}
```

**Response:**
- Stream de áudio MP3

### POST `/api/download-stream`

Faz download de vídeo em qualidade específica.

**Request:**
```json
{
  "url": "https://youtube.com/watch?v=...",
  "format_id": "18"
}
```

**Response:**
- Stream de vídeo/áudio com o formato selecionado

## ⚙️ Permissões Utilizadas

- `activeTab`: Para obter a URL da aba atual
- `scripting`: Para executar scripts nas abas
- `storage`: Para usar Chrome Storage API

## 🛡️ Tratamento de Erros

A extensão trata os seguintes cenários:

- ❌ URL inválida (não é YouTube)
- ❌ Backend offline (conexão recusada)
- ❌ Erros do servidor (5xx)
- ❌ Falhas na requisição
- ❌ Vídeos indisponíveis

Mensagens de erro amigáveis são exibidas ao usuário.

## 🚨 Troubleshooting

### A extensão não aparece
- Certifique-se de que você está em `chrome://extensions/`
- Verifique se o "Modo de desenvolvedor" está ativado

### "Não foi possível se conectar ao servidor"
- Verifique se o backend está rodando em `localhost:8000`
- Confirme o endereço em `config.js`

### Nenhuma qualidade é exibida
- Verifique os logs do console (Inspecionar > Console)
- Certifique-se de que o backend está respondendo corretamente

### O popup demora a carregar
- Na primeira abertura, as qualidades são carregadas do servidor
- Próximas vezes, são carregadas do cache (muito mais rápido)

## 📝 Notas de Desenvolvimento

- A extensão foi desenvolvida com JavaScript puro (sem frameworks)
- Usa Chrome APIs: `chrome.tabs`, `chrome.storage`
- Fetch API para requisições HTTP
- Blob API para download de arquivos

## 🔄 Fluxo de Dados

```
[Popup Aberto]
    ↓
[Verifica se é YouTube]
    ↓
[Se YouTube: Carrega qualidades do cache ou API]
    ├→ Cache disponível? → Exibe direto
    └→ Sem cache? → Requisita /formats → Armazena em cache → Exibe
    ↓
[Usuário clica em "Baixar audio" ou seleciona qualidade]
    ├→ Baixar audio → POST /download
    └→ Selecionar qualidade → POST /download-stream
    ↓
[Download iniciado automaticamente]
```

## 📄 Licença

Projeto pessoal para fins educacionais.

## 👤 Autor

Daniel - Projeto YouTube to MP3

---

**Última atualização:** 1 de fevereiro de 2026
