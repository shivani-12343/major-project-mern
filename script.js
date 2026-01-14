document.addEventListener('DOMContentLoaded', () => {
    const searchBtn = document.getElementById('search-btn');
    const usernameInput = document.getElementById('username');
    const userProfile = document.getElementById('user-profile');
    const repositories = document.getElementById('repositories');
    const errorMessage = document.getElementById('error-message');
    const skeletonLoading = document.getElementById('skeleton-loading');
    const themeToggle = document.getElementById('theme-toggle');
    const scrollTopBtn = document.getElementById('scroll-top');
    const copyProfileBtn = document.getElementById('copy-profile');
    const repoSort = document.getElementById('repo-sort');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const tryAgainBtn = document.getElementById('try-again-btn');
    
    let currentRepos = [];
    let recentSearches = JSON.parse(localStorage.getItem('recentSearches')) || [];

    initParticles();
    initTypingEffect();
    initTheme();
    initEventListeners();

    function initEventListeners() {
        searchBtn.addEventListener('click', searchUser);
        usernameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') searchUser();
        });
        
        themeToggle.addEventListener('click', toggleTheme);
        scrollTopBtn.addEventListener('click', scrollToTop);
        copyProfileBtn?.addEventListener('click', copyProfileLink);
        repoSort?.addEventListener('change', sortRepositories);
        
        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => filterRepositories(btn.dataset.filter));
        });
        
        tryAgainBtn?.addEventListener('click', () => {
            hideError();
            usernameInput.value = '';
            usernameInput.focus();
        });
        
        window.addEventListener('scroll', handleScroll);
        usernameInput.addEventListener('focus', showRecentSearches);
        usernameInput.addEventListener('blur', () => {
            setTimeout(() => hideRecentSearches(), 200);
        });
    }

    function initParticles() {
        const particlesContainer = document.getElementById('particles');
        const particleCount = 50;
        
        for (let i = 0; i < particleCount; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.left = Math.random() * 100 + '%';
            particle.style.animationDelay = Math.random() * 15 + 's';
            particle.style.animationDuration = (15 + Math.random() * 10) + 's';
            particlesContainer.appendChild(particle);
        }
    }

    function initTypingEffect() {
        const phrases = [
            'Discover amazing developers...',
            'Explore open source projects...',
            'Find collaborators worldwide...',
            'Connect with the community...'
        ];
        const typingElement = document.querySelector('.typing-text');
        let phraseIndex = 0;
        let charIndex = 0;
        let isDeleting = false;
        
        function type() {
            const currentPhrase = phrases[phraseIndex];
            
            if (isDeleting) {
                typingElement.textContent = currentPhrase.substring(0, charIndex - 1);
                charIndex--;
            } else {
                typingElement.textContent = currentPhrase.substring(0, charIndex + 1);
                charIndex++;
            }
            
            let typeSpeed = isDeleting ? 30 : 80;
            
            if (!isDeleting && charIndex === currentPhrase.length) {
                typeSpeed = 2000;
                isDeleting = true;
            } else if (isDeleting && charIndex === 0) {
                isDeleting = false;
                phraseIndex = (phraseIndex + 1) % phrases.length;
                typeSpeed = 500;
            }
            
            setTimeout(type, typeSpeed);
        }
        
        type();
    }

    function initTheme() {
        const savedTheme = localStorage.getItem('theme') || 'dark';
        document.documentElement.setAttribute('data-theme', savedTheme);
    }

    function toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        showToast(`Switched to ${newTheme} mode`, 'info');
    }

    async function searchUser() {
        const username = usernameInput.value.trim();
        if (!username) {
            showToast('Please enter a username', 'error');
            usernameInput.focus();
            return;
        }

        hideError();
        hideProfile();
        hideRepos();
        showSkeletonLoading();
        setButtonLoading(true);

        try {
            const userData = await fetchUserData(username);
            const reposData = await fetchUserRepos(username);
            
            hideSkeletonLoading();
            displayUserProfile(userData);
            displayUserRepos(reposData);
            
            saveRecentSearch(username);
            showToast(`Found ${userData.name || userData.login}!`, 'success');
        } catch (error) {
            hideSkeletonLoading();
            showError(username);
            showToast('User not found', 'error');
        } finally {
            setButtonLoading(false);
        }
    }

    async function fetchUserData(username) {
        const response = await fetch(`https://api.github.com/users/${username}`);
        if (!response.ok) throw new Error('User not found');
        return await response.json();
    }

    async function fetchUserRepos(username) {
        const response = await fetch(`https://api.github.com/users/${username}/repos?per_page=100&sort=updated`);
        if (!response.ok) throw new Error('Failed to fetch repositories');
        return await response.json();
    }

    function displayUserProfile(user) {
        document.getElementById('avatar').src = user.avatar_url;
        document.getElementById('name').textContent = user.name || user.login;
        document.getElementById('username-display').textContent = `@${user.login}`;
        document.getElementById('bio').textContent = user.bio || 'No bio available';
        
        const locationEl = document.getElementById('location');
        if (user.location) {
            locationEl.querySelector('.meta-text').textContent = user.location;
            locationEl.classList.remove('hidden');
        } else {
            locationEl.classList.add('hidden');
        }
        
        const companyEl = document.getElementById('company');
        if (user.company) {
            companyEl.querySelector('.meta-text').textContent = user.company;
            companyEl.classList.remove('hidden');
        } else {
            companyEl.classList.add('hidden');
        }
        
        const blogEl = document.getElementById('blog');
        if (user.blog) {
            const blogLink = blogEl.querySelector('.meta-link');
            blogLink.href = user.blog.startsWith('http') ? user.blog : `https://${user.blog}`;
            blogLink.textContent = user.blog.replace(/^https?:\/\//, '');
            blogEl.classList.remove('hidden');
        } else {
            blogEl.classList.add('hidden');
        }
        
        const joinedEl = document.getElementById('joined');
        const joinedDate = new Date(user.created_at).toLocaleDateString('en-US', {
            month: 'long',
            year: 'numeric'
        });
        joinedEl.querySelector('.meta-text').textContent = `Joined ${joinedDate}`;
        
        const verifiedBadge = document.getElementById('verified-badge');
        if (user.hireable) {
            verifiedBadge.classList.remove('hidden');
        } else {
            verifiedBadge.classList.add('hidden');
        }
        
        animateCounter('followers', user.followers);
        animateCounter('following', user.following);
        animateCounter('public-repos', user.public_repos);
        animateCounter('public-gists', user.public_gists);
        
        document.getElementById('profile-link').href = user.html_url;
        document.getElementById('copy-profile').dataset.url = user.html_url;
        
        userProfile.classList.remove('hidden');
    }

    function animateCounter(elementId, target) {
        const element = document.getElementById(elementId);
        const duration = 1500;
        const start = 0;
        const startTime = performance.now();
        
        function update(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const easeProgress = 1 - Math.pow(1 - progress, 3);
            const current = Math.floor(start + (target - start) * easeProgress);
            
            element.textContent = formatNumber(current);
            
            if (progress < 1) {
                requestAnimationFrame(update);
            }
        }
        
        requestAnimationFrame(update);
    }

    function formatNumber(num) {
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return num.toString();
    }

    function displayUserRepos(repos) {
        currentRepos = repos;
        renderRepositories(repos);
        repositories.classList.remove('hidden');
    }

    function renderRepositories(repos) {
        const repoList = document.getElementById('repo-list');
        repoList.innerHTML = '';
        
        repos.slice(0, 12).forEach((repo, index) => {
            const repoItem = document.createElement('div');
            repoItem.className = 'repo-item';
            repoItem.style.animationDelay = `${index * 0.05}s`;
            
            const languageColor = getLanguageColor(repo.language);
            
            repoItem.innerHTML = `
                ${repo.fork ? '<span class="fork-badge">🔀 Forked</span>' : ''}
                <h4>
                    <a href="${repo.html_url}" target="_blank">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/>
                        </svg>
                        ${repo.name}
                    </a>
                </h4>
                <p class="repo-description">${repo.description || 'No description available'}</p>
                <div class="repo-meta">
                    ${repo.language ? `
                        <span class="repo-stat">
                            <span class="language-dot" style="background: ${languageColor}"></span>
                            ${repo.language}
                        </span>
                    ` : ''}
                    <span class="repo-stat">⭐ ${formatNumber(repo.stargazers_count)}</span>
                    <span class="repo-stat">🍴 ${formatNumber(repo.forks_count)}</span>
                    ${repo.license ? `<span class="repo-stat">📄 ${repo.license.spdx_id}</span>` : ''}
                </div>
            `;
            repoList.appendChild(repoItem);
        });
    }

    function getLanguageColor(language) {
        const colors = {
            JavaScript: '#f1e05a',
            TypeScript: '#3178c6',
            Python: '#3572A5',
            Java: '#b07219',
            'C++': '#f34b7d',
            C: '#555555',
            'C#': '#239120',
            Ruby: '#701516',
            Go: '#00ADD8',
            Rust: '#dea584',
            PHP: '#4F5D95',
            Swift: '#ffac45',
            Kotlin: '#A97BFF',
            Dart: '#00B4AB',
            HTML: '#e34c26',
            CSS: '#563d7c',
            Vue: '#41b883',
            Shell: '#89e051'
        };
        return colors[language] || '#8b5cf6';
    }

    function sortRepositories() {
        const sortBy = repoSort.value;
        let sortedRepos = [...currentRepos];
        
        switch(sortBy) {
            case 'stars':
                sortedRepos.sort((a, b) => b.stargazers_count - a.stargazers_count);
                break;
            case 'forks':
                sortedRepos.sort((a, b) => b.forks_count - a.forks_count);
                break;
            case 'name':
                sortedRepos.sort((a, b) => a.name.localeCompare(b.name));
                break;
            case 'updated':
            default:
                sortedRepos.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
        }
        
        renderRepositories(sortedRepos);
    }

    function filterRepositories(filter) {
        filterBtns.forEach(btn => btn.classList.remove('active'));
        document.querySelector(`[data-filter="${filter}"]`).classList.add('active');
        
        let filteredRepos = currentRepos;
        
        switch(filter) {
            case 'starred':
                filteredRepos = currentRepos.filter(repo => repo.stargazers_count > 0);
                break;
            case 'forked':
                filteredRepos = currentRepos.filter(repo => repo.fork);
                break;
        }
        
        renderRepositories(filteredRepos);
    }

    function showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icons = {
            success: '✅',
            error: '❌',
            info: 'ℹ️'
        };
        
        toast.innerHTML = `
            <span>${icons[type]}</span>
            <span>${message}</span>
        `;
        
        container.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideDown 0.3s ease reverse';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    function copyProfileLink() {
        const url = copyProfileBtn.dataset.url;
        navigator.clipboard.writeText(url).then(() => {
            showToast('Profile link copied!', 'success');
        });
    }

    function saveRecentSearch(username) {
        recentSearches = recentSearches.filter(u => u !== username);
        recentSearches.unshift(username);
        recentSearches = recentSearches.slice(0, 5);
        localStorage.setItem('recentSearches', JSON.stringify(recentSearches));
    }

    function showRecentSearches() {
        if (recentSearches.length === 0) return;
        
        const container = document.getElementById('recent-searches');
        container.innerHTML = recentSearches.map(username => `
            <div class="suggestion-item" onclick="document.getElementById('username').value='${username}'">${username}</div>
        `).join('');
        
        document.getElementById('suggestions').classList.remove('hidden');
    }

    function hideRecentSearches() {
        document.getElementById('suggestions').classList.add('hidden');
    }

    function handleScroll() {
        if (window.scrollY > 300) {
            scrollTopBtn.classList.remove('hidden');
        } else {
            scrollTopBtn.classList.add('hidden');
        }
    }

    function scrollToTop() {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function setButtonLoading(loading) {
        if (loading) {
            searchBtn.classList.add('loading');
        } else {
            searchBtn.classList.remove('loading');
        }
    }

    function showSkeletonLoading() {
        skeletonLoading.classList.remove('hidden');
    }

    function hideSkeletonLoading() {
        skeletonLoading.classList.add('hidden');
    }

    function showError(username) {
        const errorTitle = errorMessage.querySelector('.error-title');
        const errorText = errorMessage.querySelector('.error-text');
        if (errorTitle) errorTitle.textContent = 'User Not Found';
        if (errorText) errorText.textContent = `We couldn't find "${username}" on GitHub.`;
        errorMessage.classList.remove('hidden');
    }

    function hideError() {
        errorMessage.classList.add('hidden');
    }

    function hideProfile() {
        userProfile.classList.add('hidden');
    }

    function hideRepos() {
        repositories.classList.add('hidden');
    }
});