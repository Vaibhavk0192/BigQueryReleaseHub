// Frontend Application for BigQuery Release Notes

document.addEventListener('DOMContentLoaded', () => {
    // State variables
    let allUpdates = [];
    
    // UI Elements Caching
    const searchInput = document.getElementById('search-input');
    const typeFilter = document.getElementById('type-filter');
    const refreshBtn = document.getElementById('refresh-btn');
    const refreshIcon = document.getElementById('refresh-icon');
    
    const loadingState = document.getElementById('loading-state');
    const errorState = document.getElementById('error-state');
    const errorMessage = document.getElementById('error-message');
    const retryBtn = document.getElementById('retry-btn');
    const emptyState = document.getElementById('empty-state');
    const notesGrid = document.getElementById('notes-grid');
    const feedStatus = document.getElementById('feed-status');
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');

    // Modal Elements
    const tweetModal = document.getElementById('tweet-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const cancelTweetBtn = document.getElementById('cancel-tweet-btn');
    const postTweetBtn = document.getElementById('post-tweet-btn');
    const tweetTextarea = document.getElementById('tweet-textarea');
    const modalBadge = document.getElementById('modal-badge');
    const modalDate = document.getElementById('modal-date');
    const modalPreviewText = document.getElementById('modal-preview-text');
    const charProgressBar = document.getElementById('char-progress-bar');
    const charCountNumber = document.getElementById('char-count-number');
    const tagChips = document.querySelectorAll('.tag-chip');

    // Initialize the app
    fetchReleaseNotes();

    // Event Listeners
    refreshBtn.addEventListener('click', () => fetchReleaseNotes(true));
    retryBtn.addEventListener('click', () => fetchReleaseNotes(true));
    
    searchInput.addEventListener('input', applyFilters);
    typeFilter.addEventListener('change', applyFilters);

    // Modal Events
    closeModalBtn.addEventListener('click', closeTweetModal);
    cancelTweetBtn.addEventListener('click', closeTweetModal);
    tweetTextarea.addEventListener('input', updateCharCount);
    
    // Clicking outside modal closes it
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) closeTweetModal();
    });

    // Tag chip events
    tagChips.forEach(chip => {
        chip.addEventListener('click', () => {
            const tag = chip.getAttribute('data-tag');
            let currentText = tweetTextarea.value;
            
            // Check if tag already exists in textarea
            if (!currentText.includes(tag)) {
                // Ensure spaces
                if (currentText.length > 0 && !currentText.endsWith(' ')) {
                    tweetTextarea.value += ' ';
                }
                tweetTextarea.value += tag;
                updateCharCount();
            }
        });
    });

    postTweetBtn.addEventListener('click', () => {
        const text = tweetTextarea.value;
        if (text.length > 280) {
            showToast("Tweet is too long! Max 280 characters.");
            return;
        }
        
        const twitterIntentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(twitterIntentUrl, '_blank', 'width=550,height=420,toolbar=no,menubar=no,scrollbars=yes');
        closeTweetModal();
    });

    // Fetch API function
    async function fetchReleaseNotes(force = false) {
        showSection(loadingState);
        refreshIcon.classList.add('icon-spin');
        refreshBtn.disabled = true;
        
        try {
            const url = `/api/release-notes${force ? '?force=true' : ''}`;
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.error) {
                throw new Error(data.error);
            }
            
            allUpdates = data.updates || [];
            
            // Update Status Bar
            updateStatusBar(data);
            
            // Render
            applyFilters();
            
        } catch (error) {
            console.error('Error fetching release notes:', error);
            errorMessage.textContent = error.message || 'Failed to load updates. Please check your network connection.';
            showSection(errorState);
        } finally {
            refreshIcon.classList.remove('icon-spin');
            refreshBtn.disabled = false;
        }
    }

    function updateStatusBar(data) {
        const statusText = feedStatus.querySelector('.status-text');
        const statusDot = feedStatus.querySelector('.status-dot');
        
        if (data.warning) {
            statusText.textContent = "Offline Mode (Showing cached notes)";
            statusDot.style.backgroundColor = 'var(--color-deprecation)';
        } else {
            const dateStr = data.feed_updated ? new Date(data.feed_updated).toLocaleDateString() : 'recent';
            statusText.textContent = `Synced: ${dateStr}`;
            statusDot.style.backgroundColor = 'var(--color-feature)';
        }
    }

    // Filter implementation
    function applyFilters() {
        const searchQuery = searchInput.value.toLowerCase().trim();
        const typeSelected = typeFilter.value.toLowerCase();
        
        const filtered = allUpdates.filter(update => {
            // Filter by Type
            const matchesType = typeSelected === 'all' || update.type.toLowerCase() === typeSelected;
            
            // Filter by Search Query
            const matchesSearch = !searchQuery || 
                update.type.toLowerCase().includes(searchQuery) ||
                update.date.toLowerCase().includes(searchQuery) ||
                update.content_text.toLowerCase().includes(searchQuery) ||
                update.entry_title.toLowerCase().includes(searchQuery);
                
            return matchesType && matchesSearch;
        });

        if (filtered.length === 0) {
            showSection(emptyState);
        } else {
            renderUpdates(filtered);
            showSection(notesGrid);
        }
    }

    // Render Cards in Grid
    function renderUpdates(updates) {
        notesGrid.innerHTML = '';
        
        updates.forEach(update => {
            const card = document.createElement('div');
            card.className = 'note-card';
            card.setAttribute('data-type', update.type.toLowerCase());
            
            // Format Date beautifully
            let displayDate = update.entry_title;
            if (update.date && isNaN(Date.parse(update.date)) === false) {
                const dateObj = new Date(update.date);
                displayDate = dateObj.toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                });
            }

            // Create card structure
            card.innerHTML = `
                <div class="card-header">
                    <span class="type-badge">${update.type}</span>
                    <span class="card-date">${displayDate}</span>
                </div>
                <div class="card-body">
                    ${update.content_html}
                </div>
                <div class="card-actions">
                    <div class="card-actions-left">
                        <button class="btn-card-action btn-copy" title="Copy text to clipboard">
                            <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
                                <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
                            </svg>
                        </button>
                        <a href="${update.entry_link}" target="_blank" class="btn-card-action" title="View official release documentation">
                            <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                                <polyline points="15 3 21 3 21 9"></polyline>
                                <line x1="10" y1="14" x2="21" y2="3"></line>
                            </svg>
                        </a>
                    </div>
                    <button class="btn-card-tweet">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                        </svg>
                        <span>Tweet</span>
                    </button>
            `;

            // Action: Copy Text to Clipboard
            const copyBtn = card.querySelector('.btn-copy');
            copyBtn.addEventListener('click', () => {
                const textToCopy = `[BigQuery Update - ${displayDate}] (${update.type})\n${update.content_text}\nSource: ${update.entry_link}`;
                copyToClipboard(textToCopy);
            });

            // Action: Compose Tweet
            const tweetBtn = card.querySelector('.btn-card-tweet');
            tweetBtn.addEventListener('click', () => openTweetModal(update, displayDate));

            notesGrid.appendChild(card);
        });
    }

    // Helper to toggle visible sections
    function showSection(visibleSection) {
        const sections = [loadingState, errorState, emptyState, notesGrid];
        sections.forEach(sec => {
            if (sec === visibleSection) {
                sec.classList.remove('hidden');
            } else {
                sec.classList.add('hidden');
            }
        });
    }

    // Clipboard Copy Helper
    function copyToClipboard(text) {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text)
                .then(() => showToast("Release note copied to clipboard!"))
                .catch(err => {
                    console.error("Failed to copy using clipboard API:", err);
                    fallbackCopyText(text);
                });
        } else {
            fallbackCopyText(text);
        }
    }

    function fallbackCopyText(text) {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        // Make the textarea out of viewport
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
            document.execCommand('copy');
            showToast("Copied to clipboard!");
        } catch (err) {
            console.error("Fallback copy failed:", err);
            showToast("Could not copy. Please select and copy manually.");
        }
        document.body.removeChild(textArea);
    }

    // Show Notification Toast
    function showToast(message) {
        toastMessage.textContent = message;
        toast.classList.remove('hidden');
        
        // Remove pulse animation, then trigger new animation
        toast.style.animation = 'none';
        toast.offsetHeight; /* trigger reflow */
        toast.style.animation = null;

        // Auto hide after 3 seconds
        setTimeout(() => {
            toast.classList.add('hidden');
        }, 3000);
    }

    // Tweet Modal Handlers
    function openTweetModal(update, displayDate) {
        // Pre-fill modal metadata
        modalBadge.textContent = update.type;
        modalBadge.className = `preview-badge badge-${update.type.toLowerCase()}`;
        modalDate.textContent = displayDate;
        modalPreviewText.textContent = update.content_text;

        // Generate default tweet text
        tweetTextarea.value = generateDefaultTweet(update, displayDate);
        updateCharCount();

        // Show Modal
        tweetModal.classList.remove('hidden');
        tweetTextarea.focus();
        // Set cursor to start
        tweetTextarea.setSelectionRange(0, 0);
    }

    function closeTweetModal() {
        tweetModal.classList.add('hidden');
    }

    function generateDefaultTweet(update, displayDate) {
        const prefix = `BigQuery [${displayDate}] (${update.type}): `;
        const suffix = `\n\nLink: ${update.entry_link} #GCP`;
        
        // Calculate remaining space for core content
        const maxLen = 280;
        const occupied = prefix.length + suffix.length;
        const available = maxLen - occupied;
        
        let body = update.content_text;
        
        if (body.length > available) {
            // Cut text to fit plus "..."
            body = body.substring(0, available - 3) + '...';
        }
        
        return `${prefix}${body}${suffix}`;
    }

    function updateCharCount() {
        const text = tweetTextarea.value;
        const len = text.length;
        const max = 280;
        const remaining = max - len;
        
        // Update character count text
        charCountNumber.textContent = remaining;
        
        // Circular Progress Math
        // Circular perimeter is 2 * PI * r = 2 * 3.14159 * 15.9155 = 100
        const percentage = Math.min((len / max) * 100, 100);
        charProgressBar.setAttribute('stroke-dasharray', `${percentage}, 100`);
        
        // Change colors depending on length
        if (remaining < 0) {
            charCountNumber.style.color = 'var(--color-issue)';
            charProgressBar.className.baseVal = 'progress-circle danger';
            postTweetBtn.disabled = true;
            postTweetBtn.style.opacity = '0.5';
            postTweetBtn.style.cursor = 'not-allowed';
        } else if (remaining <= 20) {
            charCountNumber.style.color = 'var(--color-deprecation)';
            charProgressBar.className.baseVal = 'progress-circle warning';
            postTweetBtn.disabled = false;
            postTweetBtn.style.opacity = '1';
            postTweetBtn.style.cursor = 'pointer';
        } else {
            charCountNumber.style.color = 'var(--text-secondary)';
            charProgressBar.className.baseVal = 'progress-circle';
            postTweetBtn.disabled = false;
            postTweetBtn.style.opacity = '1';
            postTweetBtn.style.cursor = 'pointer';
        }
    }
});
