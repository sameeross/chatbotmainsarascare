http://82.23.146.167:5678/webhook/productional// Mobile Navigation
document.addEventListener('DOMContentLoaded', function() {
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    
    if (mobileMenuBtn && mobileMenu) {
        mobileMenuBtn.addEventListener('click', function() {
            mobileMenu.classList.toggle('hidden');
        });
    }
});

// Smooth scrolling for navigation links
document.addEventListener('DOMContentLoaded', function() {
    const navLinks = document.querySelectorAll('a[href^="#"]');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            const targetId = this.getAttribute('href');
            const targetSection = document.querySelector(targetId);
            
            if (targetSection) {
                targetSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
});

// Form handling
document.addEventListener('DOMContentLoaded', function() {
    const contactForm = document.getElementById('contact-form');
    
    if (contactForm) {
        contactForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            // Get form data
            const formData = new FormData(this);
            const name = formData.get('name');
            const email = formData.get('email');
            const message = formData.get('message');
            
            // Simple validation
            if (!name || !email || !message) {
                alert('Please fill in all fields.');
                return;
            }
            
            // Simulate form submission
            alert('Thank you for your message! We will get back to you soon.');
            this.reset();
        });
    }
});

// Scroll to top functionality
document.addEventListener('DOMContentLoaded', function() {
    const scrollToTopBtn = document.getElementById('scroll-to-top');
    
    if (scrollToTopBtn) {
        // Show/hide button based on scroll position
        window.addEventListener('scroll', function() {
            if (window.pageYOffset > 300) {
                scrollToTopBtn.classList.add('show');
            } else {
                scrollToTopBtn.classList.remove('show');
            }
        });
        
        // Scroll to top when clicked
        scrollToTopBtn.addEventListener('click', function() {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }
});

// Chat Widget Class
class ChatWidget {
    constructor() {
        this.sessionId = this.generateSessionId();
        this.isMinimized = false;
        this.initializeWidget();
    }

    generateSessionId() {
        return 'bd19e7ef98d64d2087fe3a7fded57479'; // Fixed for testing
    }

    initializeWidget() {
        const chatWidget = document.querySelector('.chat-widget');
        const minimizeBtn = document.querySelector('.minimize-btn');
        const sendBtn = document.querySelector('.send-btn');
        const chatInput = document.querySelector('.chat-input');

        if (minimizeBtn) {
            minimizeBtn.addEventListener('click', () => this.toggleMinimize());
        }

        if (sendBtn && chatInput) {
            sendBtn.addEventListener('click', () => this.sendMessage());
            chatInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.sendMessage();
                }
            });
        }
    }

    toggleMinimize() {
        const chatBody = document.querySelector('.chat-body');
        const minimizeBtn = document.querySelector('.minimize-btn i');
        
        if (chatBody && minimizeBtn) {
            this.isMinimized = !this.isMinimized;
            
            if (this.isMinimized) {
                chatBody.style.display = 'none';
                minimizeBtn.className = 'fas fa-plus';
            } else {
                chatBody.style.display = 'flex';
                minimizeBtn.className = 'fas fa-minus';
            }
        }
    }

    async sendMessage() {
        const chatInput = document.querySelector('.chat-input');
        const message = chatInput.value.trim();
        
        if (!message) return;

        // Add user message to chat
        this.addMessage(message, 'user');
        chatInput.value = '';

        // Show typing indicator
        this.showTypingIndicator();

        try {
            // Send to webhook via local proxy
            const response = await this.sendToWebhook(message);
            
            // Remove typing indicator
            this.removeTypingIndicator();
            
            // Add bot response
            this.addMessage(response.output, 'bot');
            
        } catch (error) {
            console.error('Error sending message:', error);
            this.removeTypingIndicator();
            this.addMessage("I'm having trouble connecting right now. Please try again in a moment.", 'bot');
        }
    }

    async sendToWebhook(message) {
        // Build query parameters for GET request
        const params = new URLSearchParams({
            sessionId: this.sessionId,
            action: "sendMessage",
            chatInput: message
        });
        
        // Use proxy endpoint to avoid CORS issues
        const proxyUrl = `/api/proxy?${params}`;
        console.log('Sending message via proxy:', proxyUrl);
        
        try {
            const response = await fetch(proxyUrl, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json'
                }
            });
            
            console.log('Response status:', response.status);
            
            if (!response.ok) {
                throw new Error(`Server responded with ${response.status}`);
            }
            
            // Get the raw response text first
            const rawResponse = await response.text();
            console.log('Raw webhook response:', rawResponse);
            
            // Handle empty response
            if (!rawResponse || rawResponse.trim() === '') {
                console.log('Received empty response from webhook');
                return {
                    output: "I received your message but didn't get a response. Please try again."
                };
            }
            
            // Try to parse as JSON
            let data;
            try {
                data = JSON.parse(rawResponse);
                console.log('Parsed webhook response:', data);
            } catch (parseError) {
                console.error('Failed to parse webhook response as JSON:', parseError);
                return {
                    output: "I received your message but got an invalid response format. Please try again."
                };
            }
            
            // Handle the expected response format: {"output": "message"}
            if (data.output) {
                return data;
            }
            
            // Handle array response format from n8n
            if (Array.isArray(data) && data.length > 0) {
                return data[0];
            }
            
            // Handle workflow error
            if (data.message && data.message === 'Error in workflow') {
                return {
                    output: "I'm experiencing a workflow error. Please check your n8n workflow configuration. The webhook is receiving data correctly, but there's an issue in the workflow processing."
                };
            }
            
            // Handle raw webhook data response (when n8n just echoes the webhook data)
            if (data.query && data.query.chatInput) {
                return {
                    output: `I received your message: "${data.query.chatInput}". However, the workflow is not processing it properly. Please check your n8n workflow configuration.`
                };
            }
            
            // If no output field, try to use the message field or provide a default
            if (data.message) {
                return { output: data.message };
            }
            
            // Fallback for unexpected response format
            return {
                output: "I received your message but got an unexpected response format. Please try again."
            };
            
        } catch (error) {
            console.error('Webhook error:', error);
            throw error;
        }
    }

    addMessage(content, sender) {
        const chatMessages = document.querySelector('.chat-messages');
        if (!chatMessages) return;

        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}`;
        
        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';
        
        if (sender === 'bot') {
            const icon = document.createElement('i');
            icon.className = 'fas fa-robot';
            messageContent.appendChild(icon);
        }
        
        const text = document.createElement('p');
        text.textContent = content;
        messageContent.appendChild(text);
        
        messageDiv.appendChild(messageContent);
        chatMessages.appendChild(messageDiv);
        
        this.scrollToBottom();
    }

    showTypingIndicator() {
        const chatMessages = document.querySelector('.chat-messages');
        if (!chatMessages) return;

        const typingDiv = document.createElement('div');
        typingDiv.className = 'message bot typing-indicator';
        typingDiv.id = 'typing-indicator';
        
        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';
        
        const icon = document.createElement('i');
        icon.className = 'fas fa-robot';
        messageContent.appendChild(icon);
        
        const typingText = document.createElement('div');
        typingText.className = 'typing-dots';
        typingText.innerHTML = '<span></span><span></span><span></span>';
        messageContent.appendChild(typingText);
        
        typingDiv.appendChild(messageContent);
        chatMessages.appendChild(typingDiv);
        
        this.scrollToBottom();
    }

    removeTypingIndicator() {
        const typingIndicator = document.getElementById('typing-indicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }
    }

    scrollToBottom() {
        const chatMessages = document.querySelector('.chat-messages');
        if (chatMessages) {
            chatMessages.scrollTop = chatMessages.scrollHeight;
        }
    }
}

// Initialize chat widget when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    new ChatWidget();
});