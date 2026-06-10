let messageHistory = [];

function addMessage(message, isUser = false) {
    const chatBox = document.getElementById('chat-box');
    const messageDiv = document.createElement('div');
    messageDiv.className = isUser ? 'user-message' : 'bot-message';
    
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.innerHTML = message;
    
    messageDiv.appendChild(contentDiv);
    chatBox.appendChild(messageDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
}

function sendMessage() {
    const input = document.getElementById('user-input');
    const userMsg = input.value.trim();

    if (!userMsg) return;

    // Add user message
    addMessage(userMsg, true);
    input.value = '';

    // Show typing indicator
    const typingDiv = document.createElement('div');
    typingDiv.className = 'bot-message typing';
    typingDiv.innerHTML = '<div class="message-content">Analyzing your query...</div>';
    document.getElementById('chat-box').appendChild(typingDiv);

    // Add green bonds context to the message
    const context = {
        message: userMsg,
        history: messageHistory,
        context: "green_bonds_specialist"
    };

    fetch('/api/gemini-chat', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(context)
    })
    .then(res => res.json())
    .then(data => {
        // Remove typing indicator
        document.querySelector('.typing')?.remove();
        
        // Add bot response
        addMessage(data.reply);
        
        // Update message history
        messageHistory.push({ role: 'user', content: userMsg });
        messageHistory.push({ role: 'assistant', content: data.reply });
        
        // Keep history limited to last 10 messages
        if (messageHistory.length > 10) {
            messageHistory = messageHistory.slice(-10);
        }
    })
    .catch((err) => {
        console.error(err);
        document.querySelector('.typing')?.remove();
        addMessage('Sorry, I encountered an error. Please try again.');
    });
}

// Optional: Send message when pressing "Enter"
document.addEventListener("DOMContentLoaded", () => {
    const input = document.getElementById("user-input");
    input.addEventListener("keypress", function (e) {
        if (e.key === "Enter") {
            sendMessage();
        }
    });
});
