document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const form = document.getElementById('search-form');
    const input = document.getElementById('search-input');
    const resultContainer = document.getElementById('result-container');
    const loader = document.getElementById('loader');
    const errorMessage = document.getElementById('error-message');
    const wordTitle = document.getElementById('word-title');
    const phoneticText = document.getElementById('phonetic-text');
    const audioBtn = document.getElementById('audio-btn');
    const definitionsList = document.getElementById('definitions-list');
    const synonymsContainer = document.getElementById('synonyms-container');
    const synonymsList = document.getElementById('synonyms-list');
    const sourceUrl = document.getElementById('source-url');
    const saveBtn = document.getElementById('save-word-btn');
    const savedWordsList = document.getElementById('saved-words-list');

    let currentAudioUrl = '';
    let currentWord = '';

    // Load saved words from LocalStorage on startup
    let savedWords = JSON.parse(localStorage.getItem('wordlySaved')) || [];
    renderSavedWords();

    // Event Listener: Form Submit
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const word = input.value.trim();
        
        if (!word) {
            showError('Please enter a word to search.');
            return;
        }

        await fetchWordData(word);
    });

    // Event Listener: Audio Play
    audioBtn.addEventListener('click', () => {
        if (currentAudioUrl) {
            const audio = new Audio(currentAudioUrl);
            audio.play();
        } else {
            showError('No audio available for this word.');
        }
    });

    // Event Listener: Save Word
    saveBtn.addEventListener('click', () => {
        if (currentWord && !savedWords.includes(currentWord)) {
            savedWords.push(currentWord);
            localStorage.setItem('wordlySaved', JSON.stringify(savedWords));
            renderSavedWords();
            updateSaveButtonState();
        } else if (savedWords.includes(currentWord)) {
            // Optional: Remove if already saved? Or just alert.
            // For this implementation, we just update text
            alert('Word already saved!');
        }
    });

    // Function: Fetch Data from API
    async function fetchWordData(word) {
        showLoader();
        hideError();
        resultContainer.classList.add('hidden');

        try {
            const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${word}`);
            
            if (!response.ok) {
                throw new Error('Word not found');
            }

            const data = await response.json();
            const wordData = data[0]; // API returns an array, we take the first entry

            displayData(wordData);
            
        } catch (error) {
            showError(error.message === 'Word not found' 
                ? `Sorry, we couldn't find definitions for "${word}".` 
                : 'Network error. Please check your connection.');
        } finally {
            hideLoader();
        }
    }

    // Function: Display Data in DOM
    function displayData(data) {
        currentWord = data.word;
        
        // 1. Set Word & Phonetic
        wordTitle.textContent = data.word;
        phoneticText.textContent = data.phonetic || '';
        
        // 2. Handle Audio
        // Find a phonetic entry that actually has audio
        const phoneticWithAudio = data.phonetics.find(p => p.audio && p.audio !== '');
        currentAudioUrl = phoneticWithAudio ? phoneticWithAudio.audio : '';
        
        if (!currentAudioUrl) {
            audioBtn.style.opacity = '0.5';
            audioBtn.style.pointerEvents = 'none';
        } else {
            audioBtn.style.opacity = '1';
            audioBtn.style.pointerEvents = 'auto';
        }

        // 3. Render Definitions
        definitionsList.innerHTML = ''; // Clear previous
        
        data.meanings.forEach(meaning => {
            const meaningGroup = document.createElement('div');
            
            // Part of Speech (e.g., noun, verb)
            const posTitle = document.createElement('div');
            posTitle.className = 'part-of-speech';
            posTitle.textContent = meaning.partOfSpeech;
            meaningGroup.appendChild(posTitle);

            // Loop through definitions
            meaning.definitions.slice(0, 3).forEach((def, index) => { // Limit to top 3 for cleanliness
                const defItem = document.createElement('div');
                defItem.className = 'definition-item';
                
                defItem.innerHTML = `
                    <span class="def-marker">${index + 1}.</span>
                    <div class="definition-text">
                        <p>${def.definition}</p>
                        ${def.example ? `<p class="example">"${def.example}"</p>` : ''}
                    </div>
                `;
                meaningGroup.appendChild(defItem);
            });

            definitionsList.appendChild(meaningGroup);
        });

        // 4. Render Synonyms
        synonymsList.innerHTML = '';
        let allSynonyms = [];
        data.meanings.forEach(m => {
            if(m.synonyms && m.synonyms.length > 0) {
                allSynonyms = [...allSynonyms, ...m.synonyms.slice(0, 5)];
            }
        });

        if (allSynonyms.length > 0) {
            synonymsContainer.classList.remove('hidden');
            // Remove duplicates and limit
            const uniqueSynonyms = [...new Set(allSynonyms)].slice(0, 8);
            
            uniqueSynonyms.forEach(syn => {
                const tag = document.createElement('span');
                tag.className = 'synonym-tag';
                tag.textContent = syn;
                tag.addEventListener('click', () => {
                    input.value = syn;
                    fetchWordData(syn); // Search for synonym on click
                });
                synonymsList.appendChild(tag);
            });
        } else {
            synonymsContainer.classList.add('hidden');
        }

        // 5. Source URL
        if (data.sourceUrls && data.sourceUrls.length > 0) {
            sourceUrl.href = data.sourceUrls[0];
        }

        updateSaveButtonState();
        resultContainer.classList.remove('hidden');
    }

    // Function: Render Saved Words
    function renderSavedWords() {
        savedWordsList.innerHTML = '';
        if (savedWords.length === 0) {
            savedWordsList.innerHTML = '<p class="empty-history">No words saved yet.</p>';
            return;
        }

        savedWords.forEach(word => {
            const chip = document.createElement('div');
            chip.className = 'saved-chip';
            chip.textContent = word;
            chip.addEventListener('click', () => {
                input.value = word;
                fetchWordData(word);
                // Scroll to top
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
            savedWordsList.appendChild(chip);
        });
    }

    function updateSaveButtonState() {
        if (savedWords.includes(currentWord)) {
            saveBtn.textContent = 'Saved';
            saveBtn.style.backgroundColor = 'var(--primary-color)';
            saveBtn.style.color = '#fff';
        } else {
            saveBtn.textContent = 'Save Word';
            saveBtn.style.backgroundColor = 'transparent';
            saveBtn.style.color = 'var(--primary-color)';
        }
    }

    // UI Helpers
    function showLoader() {
        loader.classList.remove('hidden');
    }

    function hideLoader() {
        loader.classList.add('hidden');
    }

    function showError(msg) {
        errorMessage.textContent = msg;
        errorMessage.classList.remove('hidden');
    }

    function hideError() {
        errorMessage.classList.add('hidden');
    }
});