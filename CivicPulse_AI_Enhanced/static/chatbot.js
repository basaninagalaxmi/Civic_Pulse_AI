(() => {
  const launcher = document.getElementById('chatLauncher');
  const panel = document.getElementById('chatPanel');
  const close = document.getElementById('chatClose');
  const form = document.getElementById('chatForm');
  const input = document.getElementById('chatInput');
  const send = document.getElementById('chatSend');
  const messages = document.getElementById('chatMessages');
  const language = document.getElementById('chatLanguage');
  const clear = document.getElementById('chatClear');
  let history = [];

  function openChat(open) {
    panel.hidden = !open;
    launcher.setAttribute('aria-expanded', String(open));
    if (open) input.focus();
  }
  function addMessage(text, role) {
    const bubble = document.createElement('div');
    bubble.className = `chat-bubble ${role === 'user' ? 'user-message' : 'assistant-message'}`;
    bubble.textContent = text;
    messages.appendChild(bubble);
    messages.scrollTop = messages.scrollHeight;
    return bubble;
  }
  launcher.addEventListener('click', () => openChat(panel.hidden));
  close.addEventListener('click', () => openChat(false));
  clear.addEventListener('click', () => {
    history = [];
    messages.replaceChildren();
    const greeting = language.value === 'te'
      ? 'నమస్కారం! పౌర సమస్యలు, శాఖలు, తీవ్రత మరియు ఫిర్యాదు ట్రాకింగ్ గురించి నేను మార్గనిర్దేశం చేయగలను. మీకు ఎలా సహాయపడగలను?'
      : 'Hello! I can guide you about civic complaints, departments, severity and tracking. How can I help?';
    addMessage(greeting, 'assistant');
  });
  language.addEventListener('change', () => {
    const text = language.value === 'te'
      ? 'ఇకపై నేను తెలుగులో సమాధానం ఇస్తాను. మీ పౌర సమస్య గురించి అడగండి.'
      : 'I will now reply in English. Ask me about your civic issue.';
    addMessage(text, 'assistant');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const message = input.value.trim();
    if (!message || send.disabled) return;
    addMessage(message, 'user');
    input.value = '';
    send.disabled = true;
    send.textContent = '...';
    const waiting = addMessage(language.value === 'te' ? 'సమాధానం సిద్ధం చేస్తున్నాను…' : 'Thinking…', 'assistant');

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({message, language: language.value, history})
      });
      const data = await response.json();
      waiting.remove();
      if (!response.ok) throw new Error(data.error || 'The assistant is unavailable.');
      addMessage(data.reply, 'assistant');
      history.push({role: 'user', text: message}, {role: 'assistant', text: data.reply});
      history = history.slice(-8);
    } catch (error) {
      addMessage(error.message || 'Sorry, something went wrong. Please try again.', 'assistant');
    } finally {
      send.disabled = false;
      send.textContent = 'Send';
      input.focus();
    }
  });
})();
