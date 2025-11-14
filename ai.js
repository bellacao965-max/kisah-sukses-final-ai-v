(function(){
const chatToggle = document.getElementById('chatToggle');
const chatPanel = document.getElementById('chatPanel');
const chatClose = document.getElementById('chatClose');
const chatForm = document.getElementById('chatForm');
const chatInput = document.getElementById('chatInput');
const chatMessages = document.getElementById('chatMessages');

function addMessage(text, who='ai'){
  const d = document.createElement('div');
  d.className = 'msg ' + (who==='user' ? 'user' : 'ai');
  d.innerText = text;
  chatMessages.appendChild(d);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

chatToggle.addEventListener('click', ()=>{
  chatPanel.classList.toggle('hidden');
  chatPanel.setAttribute('aria-hidden', chatPanel.classList.contains('hidden'));
});

chatClose.addEventListener('click', ()=>{ chatPanel.classList.add('hidden'); chatPanel.setAttribute('aria-hidden', 'true'); });

chatForm.addEventListener('submit', async (e)=>{
  e.preventDefault();
  const prompt = chatInput.value.trim();
  if(!prompt) return;
  addMessage(prompt, 'user');
  chatInput.value = '';
  addMessage('Memikirkan jawaban...', 'ai');
  try{
    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ prompt: buildPrompt(prompt) })
    });
    const j = await res.json();
    const placeholders = Array.from(chatMessages.querySelectorAll('.msg.ai')).filter(m=>m.innerText.includes('Memikirkan jawaban'));
    placeholders.forEach(p=>p.remove());
    if(j.error) addMessage('Error: ' + j.error, 'ai');
    else addMessage(j.text || 'AI tidak memberikan jawaban', 'ai');
  }catch(err){
    console.error(err);
    addMessage('Gagal menghubungi server AI', 'ai');
  }
});

function buildPrompt(userText){
  return "Kamu adalah Mentor AI untuk aplikasi \"Kisah Sukses\".\nTugas: dari teks pengguna, buat ringkasan 3 poin pelajaran, berikan 2 langkah tindakan praktis, dan tutup dengan satu kalimat motivasi.\nJawab singkat, ramah, dan bahasa Indonesia.\nTeks: \"" + userText + "\"";
}

const sample = [
  {title:'Dari Tukang Service Jadi Pengusaha', body:'Bekerja keras, belajar dari pelanggan, fokus pada kualitas.'},
  {title:'Sukses dari Hobi', body:'Mulai kecil, konsisten, bangun audiens.'},
  {title:'Bangkit Setelah Kegagalan', body:'Belajar dari kesalahan, coba lagi, jaga kesehatan mental.'}
];

const list = document.getElementById('storyList');
sample.forEach(s=>{
  const el = document.createElement('div');
  el.className='story';
  el.innerHTML = `<strong>${s.title}</strong><p>${s.body}</p><button class="ask-btn">Minta AI Ringkas</button>`;
  el.querySelector('.ask-btn').addEventListener('click', ()=> {
    chatPanel.classList.remove('hidden');
    chatInput.value = s.body;
    chatInput.focus();
  });
  list.appendChild(el);
});
})();
