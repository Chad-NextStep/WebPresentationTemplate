// Presentation Framework JavaScript
// ==================================

document.addEventListener('DOMContentLoaded', function() {
    const slides = document.querySelectorAll('.slide');
    const navDots = document.querySelectorAll('.nav-dot');
    let currentSlide = 0;
    let isAnimating = false;
    const animationDuration = 700; // matches CSS transition

    // Initialize
    function init() {
        // Check URL hash for starting slide (1-indexed in URL, 0-indexed internally)
        let startSlide = 0;
        const hash = window.location.hash;
        if (hash) {
            const slideNum = parseInt(hash.substring(1), 10);
            if (!isNaN(slideNum) && slideNum >= 1 && slideNum <= slides.length) {
                startSlide = slideNum - 1;
            }
        }

        // Function to show the starting slide
        function showStartSlide() {
            slides.forEach((slide, i) => {
                slide.classList.remove('active', 'prev', 'next');
                if (i === startSlide) {
                    slide.classList.add('active');
                } else if (i < startSlide) {
                    slide.classList.add('prev');
                } else {
                    slide.classList.add('next');
                }
            });
            navDots.forEach((dot, i) => {
                dot.classList.toggle('active', i === startSlide);
            });
            currentSlide = startSlide;
            history.replaceState(null, '', `#${startSlide + 1}`);
        }

        // Wait for first slide background video to load (if present)
        const firstSlide = document.getElementById('slide-1');
        const firstVideo = firstSlide ? firstSlide.querySelector('.video-bg') : null;

        const firstContent = firstSlide ? firstSlide.querySelector('.slide-content') : null;
        if (firstContent) {
            firstContent.style.opacity = '0';
        }

        if (firstVideo) {
            if (firstVideo.readyState >= 3) {
                showStartSlide();
                if (firstContent) {
                    firstContent.style.transition = 'opacity 0.5s ease-in';
                    firstContent.style.opacity = '1';
                }
            } else {
                firstVideo.addEventListener('canplay', function onCanPlay() {
                    firstVideo.removeEventListener('canplay', onCanPlay);
                    showStartSlide();
                    if (firstContent) {
                        firstContent.style.transition = 'opacity 0.5s ease-in';
                        firstContent.style.opacity = '1';
                    }
                });
            }
        } else {
            showStartSlide();
            if (firstContent) {
                firstContent.style.transition = 'opacity 0.5s ease-in';
                firstContent.style.opacity = '1';
            }
        }

        setupEventListeners();
    }

    // Circle expand transition overlay
    const circleExpandTransition = document.getElementById('circle-expand-transition');
    const transitionDuration = 2000;
    const slideChangeAt = 1300;

    // Circle expand animation keyframes (Web Animations API)
    const circleExpandKeyframes = [
        { transform: 'translate(-50%, -50%) scale(0)', opacity: 1, offset: 0 },
        { transform: 'translate(-50%, -50%) scale(0.5)', opacity: 1, offset: 0.35 },
        { transform: 'translate(-50%, -50%) scale(0.6)', opacity: 1, offset: 0.45 },
        { transform: 'translate(-50%, -50%) scale(30)', opacity: 1, offset: 0.65 },
        { transform: 'translate(-50%, -50%) scale(50)', opacity: 0, offset: 0.85 },
        { transform: 'translate(-50%, -50%) scale(50)', opacity: 0, offset: 1 },
    ];
    const circleExpandTiming = { duration: 2000, easing: 'ease-in-out', fill: 'forwards' };

    // Config loaded from js/slide-config.js
    const transitionConfig = SlideConfig.transitions;
    const slideGroups = SlideConfig.groups;

    // ===========================================
    // SLIDE ID HELPERS
    // ===========================================
    function getCurrentSlideId() {
        return slides[currentSlide]?.id || null;
    }

    function getSlideId(index) {
        return slides[index]?.id || null;
    }

    function isCurrentSlide(slideId) {
        return getCurrentSlideId() === slideId;
    }

    function isTargetSlide(index, slideId) {
        return getSlideId(index) === slideId;
    }

    function getSlide(slideId) {
        return document.getElementById(slideId);
    }

    // Transition handlers map
    const transitionHandlers = {
        logoShrink: (index) => playLogoShrinkTransition(index),
        logoExpand: (index) => playLogoExpandTransition(index),
        alvaro: (index) => playAlvaroTransition(index),
        cube: (index) => playCubeTransition(index),
        circleExpand: (index) => playCircleExpandTransition(index),
        wipe: (index) => playWipeTransition(index),
        crossfade: (index) => playBackgroundCrossfade(index),
        dissolve: (index) => playDissolveTransition(index),
        hartzet: (index) => playHartzetTransition(index),
        boxSlide: (index) => playBoxSlideTransition(index),
        pageTurn: (index) => playPageTurnTransition(index),
    };

    // Look up transition for a slide pair
    function getTransition(fromId, toId) {
        // Check exact match first
        const exactKey = `${fromId}→${toId}`;
        if (transitionConfig[exactKey]) {
            return transitionConfig[exactKey];
        }

        // Check bidirectional matches
        const bidiKey1 = `${fromId}↔${toId}`;
        const bidiKey2 = `${toId}↔${fromId}`;
        if (transitionConfig[bidiKey1]) return transitionConfig[bidiKey1];
        if (transitionConfig[bidiKey2]) return transitionConfig[bidiKey2];

        // Check group-based transitions
        for (const [groupName, groupSlides] of Object.entries(slideGroups)) {
            const fromIdx = groupSlides.indexOf(fromId);
            const toIdx = groupSlides.indexOf(toId);
            if (fromIdx !== -1 && toIdx !== -1) {
                const groupTransition = SlideConfig.groupTransitions[groupName];
                if (groupTransition) {
                    // For pageTurn, only apply forward
                    if (groupTransition === 'pageTurn' && toIdx !== fromIdx + 1) {
                        continue;
                    }
                    return groupTransition;
                }
            }
        }

        return null; // No custom transition, use default
    }

    // Show specific slide
    function showSlide(index) {
        if (isAnimating) return;
        if (index < 0 || index >= slides.length) return;
        if (index === currentSlide) return;

        isAnimating = true;

        const fromId = slides[currentSlide].id;
        const toId = slides[index].id;
        const transition = getTransition(fromId, toId);

        if (transition && transitionHandlers[transition]) {
            transitionHandlers[transition](index);
        } else {
            performSlideChange(index);
        }
    }

    // Box slide transition (vertical slide on content box only)
    function playBoxSlideTransition(index) {
        const goingForward = index > currentSlide;
        const outgoingSlide = slides[currentSlide];
        const incomingSlide = slides[index];
        const outgoingBox = outgoingSlide.querySelector('.engage-content-box');
        const incomingBox = incomingSlide.querySelector('.engage-content-box');

        if (!outgoingBox || !incomingBox) {
            performSlideChange(index);
            return;
        }

        incomingBox.style.transition = 'none';
        incomingBox.style.transform = goingForward ? 'translate3d(0, 120%, 0)' : 'translate3d(0, -120%, 0)';

        incomingSlide.style.opacity = '1';
        incomingSlide.style.visibility = 'visible';

        incomingBox.offsetHeight;

        outgoingBox.style.transition = 'transform 0.45s cubic-bezier(0, 0, 0.20, 1)';
        outgoingBox.style.transform = goingForward ? 'translate3d(0, -120%, 0)' : 'translate3d(0, 120%, 0)';

        incomingBox.style.transition = 'transform 0.45s cubic-bezier(0, 0, 0.20, 1)';
        incomingBox.style.transform = 'translate3d(0, 0, 0)';

        setTimeout(() => {
            performSlideChange(index);
            outgoingBox.style.transition = 'none';
            outgoingBox.style.transform = '';
            incomingBox.style.transform = '';
            setTimeout(() => {
                outgoingBox.style.transition = '';
                incomingBox.style.transition = '';
                outgoingSlide.style.opacity = '';
                outgoingSlide.style.visibility = '';
                incomingSlide.style.opacity = '';
                incomingSlide.style.visibility = '';
            }, 50);
        }, 470);
    }

    // Hartzet slide-in transition
    function playHartzetTransition(index) {
        const goingForward = index > currentSlide;
        const outgoingSlide = slides[currentSlide];
        const incomingSlide = slides[index];
        const easing = 'cubic-bezier(0.54, 0.35, 0.29, 0.99)';
        const contentEasing = 'cubic-bezier(.25, 1, .5, 1.25)';

        incomingSlide.style.transition = 'none';
        incomingSlide.style.zIndex = '10';
        incomingSlide.style.transform = goingForward ? 'translateX(100%)' : 'translateX(-100%)';
        incomingSlide.style.opacity = '1';
        incomingSlide.style.visibility = 'visible';
        incomingSlide.classList.add('active');

        outgoingSlide.style.transition = `background-color 0.8s ${easing}`;

        const incomingContent = incomingSlide.querySelector('.slide-content');
        if (incomingContent) {
            incomingContent.style.transition = 'none';
            incomingContent.style.opacity = '0';
            incomingContent.style.transform = goingForward ? 'translateX(50px)' : 'translateX(-50px)';
        }

        incomingSlide.offsetHeight;

        incomingSlide.style.transition = `transform 0.8s ${easing}`;
        incomingSlide.style.transform = 'translateX(0)';

        if (incomingContent) {
            setTimeout(() => {
                incomingContent.style.transition = `opacity 0.5s ${contentEasing}, transform 0.5s ${contentEasing}`;
                incomingContent.style.opacity = '1';
                incomingContent.style.transform = 'translateX(0)';
            }, 400);
        }

        setTimeout(() => {
            performSlideChange(index);
            incomingSlide.style.transition = '';
            incomingSlide.style.zIndex = '';
            incomingSlide.style.transform = '';
            incomingSlide.style.opacity = '';
            incomingSlide.style.visibility = '';
            outgoingSlide.style.transition = '';
            outgoingSlide.style.backgroundColor = '';
            if (incomingContent) {
                incomingContent.style.transition = '';
                incomingContent.style.opacity = '';
                incomingContent.style.transform = '';
            }
        }, 1000);
    }

    // Alvaro futuristic enclosing panels transition
    function playAlvaroTransition(index) {
        const container = document.querySelector('.slides-container');
        const overlay = document.createElement('div');
        overlay.className = 'alvaro-transition-overlay';
        overlay.innerHTML = '<div class="alvaro-panel alvaro-panel-top"></div>' +
                           '<div class="alvaro-panel alvaro-panel-bottom"></div>';
        container.appendChild(overlay);
        overlay.offsetHeight;

        overlay.classList.add('closing');

        setTimeout(() => {
            performSlideChange(index);
        }, 600);

        setTimeout(() => {
            overlay.classList.remove('closing');
            overlay.classList.add('opening');
        }, 750);

        setTimeout(() => {
            overlay.remove();
        }, 1500);
    }

    // Circle expand transition (Web Animations API)
    function playCircleExpandTransition(index) {
        const outgoingSlide = slides[currentSlide];
        const incomingSlide = slides[index];
        const circle = circleExpandTransition ? circleExpandTransition.querySelector('.transition-circle') : null;

        if (!circleExpandTransition || !circle) {
            performSlideChange(index);
            return;
        }

        outgoingSlide.style.transition = 'none';
        incomingSlide.style.transition = 'none';

        incomingSlide.style.opacity = '0';
        incomingSlide.style.visibility = 'visible';
        incomingSlide.style.zIndex = '1';
        outgoingSlide.style.zIndex = '2';

        circleExpandTransition.style.opacity = '1';
        circleExpandTransition.style.visibility = 'visible';

        const anim = circle.animate(circleExpandKeyframes, circleExpandTiming);

        setTimeout(() => {
            outgoingSlide.style.transition = 'opacity 0.6s ease-out';
            incomingSlide.style.transition = 'opacity 0.6s ease-in';
            outgoingSlide.style.opacity = '0';
            incomingSlide.style.opacity = '1';
        }, 1300);

        anim.onfinish = () => {
            setTimeout(() => {
                outgoingSlide.style.transition = '';
                outgoingSlide.style.opacity = '';
                outgoingSlide.style.zIndex = '';
                incomingSlide.style.transition = '';
                incomingSlide.style.opacity = '';
                incomingSlide.style.visibility = '';
                incomingSlide.style.zIndex = '';
                circleExpandTransition.style.opacity = '';
                circleExpandTransition.style.visibility = '';
                performSlideChange(index);
            }, 200);
        };
    }

    // Dissolve transition
    function playDissolveTransition(index) {
        const slideFrom = slides[currentSlide];
        const slideTo = slides[index];

        slideTo.style.transition = 'none';
        slideTo.style.opacity = '1';
        slideTo.style.visibility = 'visible';
        slideTo.style.zIndex = '5';

        slideFrom.style.zIndex = '10';
        slideFrom.style.transition = 'opacity 1.2s ease-in-out';
        slideFrom.style.opacity = '0';

        setTimeout(() => {
            slideTo.style.transition = 'none';
            performSlideChange(index);
            slideTo.offsetHeight;
            slideFrom.style.transition = '';
            slideFrom.style.opacity = '';
            slideFrom.style.zIndex = '';
            slideTo.style.opacity = '';
            slideTo.style.visibility = '';
            slideTo.style.zIndex = '';
            slideTo.style.transition = '';
        }, 1300);
    }

    // Cube rotation transition
    function playCubeTransition(index) {
        const slideFrom = slides[currentSlide];
        const slideTo = slides[index];
        const container = document.querySelector('.slides-container');
        const containerRect = container.getBoundingClientRect();
        const halfWidth = containerRect.width / 2;

        const cubeWrapper = document.createElement('div');
        cubeWrapper.style.cssText = `
            position: absolute;
            top: 0; left: 0;
            width: 100%; height: 100%;
            transform-style: preserve-3d;
            transform: translateZ(-${halfWidth}px);
            z-index: 20;
        `;

        container.style.perspective = halfWidth + 'px';
        container.style.overflow = 'hidden';

        const frontFace = slideFrom.cloneNode(true);
        frontFace.style.cssText = `
            position: absolute; top: 0; left: 0;
            width: 100%; height: 100%;
            opacity: 1; visibility: visible;
            backface-visibility: hidden;
            transform: translateZ(${halfWidth}px);
        `;
        frontFace.classList.remove('active', 'prev', 'next');

        const rightFace = slideTo.cloneNode(true);
        rightFace.style.cssText = `
            position: absolute; top: 0; left: 0;
            width: 100%; height: 100%;
            opacity: 1; visibility: visible;
            backface-visibility: hidden;
            transform: rotateY(90deg) translateZ(${halfWidth}px);
        `;
        rightFace.classList.remove('active', 'prev', 'next');

        cubeWrapper.appendChild(frontFace);
        cubeWrapper.appendChild(rightFace);
        slideFrom.style.opacity = '0';
        container.appendChild(cubeWrapper);
        cubeWrapper.offsetHeight;

        cubeWrapper.style.transition = 'transform 0.5s ease-in-out';
        cubeWrapper.style.transform = `translateZ(-${halfWidth}px) scale(0.75)`;

        setTimeout(() => {
            cubeWrapper.style.transition = 'transform 1.2s ease-in-out';
            cubeWrapper.style.transform = `translateZ(-${halfWidth}px) scale(0.75) rotateY(-90deg)`;
        }, 550);

        setTimeout(() => {
            cubeWrapper.style.transition = 'transform 0.5s ease-in-out';
            cubeWrapper.style.transform = `translateZ(-${halfWidth}px) scale(1) rotateY(-90deg)`;
        }, 1800);

        setTimeout(() => {
            slideTo.style.transition = 'none';
            performSlideChange(index);
            slideTo.offsetHeight;
            slideFrom.style.opacity = '';
            cubeWrapper.remove();
            container.style.perspective = '';
            container.style.overflow = '';
            requestAnimationFrame(() => {
                slideTo.style.transition = '';
            });
        }, 2400);
    }

    // Logo shrink transition
    function playLogoShrinkTransition(index) {
        const slideFrom = slides[currentSlide];
        const slideTo = slides[index];
        const heroLogo = slideFrom.querySelector('.hero-logo img, .cesmii-hero-logo img');
        const targetLogo = slideTo.querySelector('.corner-logo, .cesmii-logo-small');
        const overlay = slideFrom.querySelector('.darker-overlay');
        const slideFromBackground = slideFrom.querySelector('.slide-background');

        const scrollIndicator = slideFrom.querySelector('.scroll-indicator');
        if (scrollIndicator) {
            scrollIndicator.style.display = 'none';
        }

        if (heroLogo && targetLogo) {
            const heroRect = heroLogo.getBoundingClientRect();
            slideTo.style.visibility = 'visible';
            slideTo.style.opacity = '0';
            const targetRect = targetLogo.getBoundingClientRect();
            slideTo.style.visibility = '';
            slideTo.style.opacity = '';

            const animatedLogo = heroLogo.cloneNode(true);
            animatedLogo.style.position = 'fixed';
            animatedLogo.style.top = heroRect.top + 'px';
            animatedLogo.style.left = heroRect.left + 'px';
            animatedLogo.style.width = heroRect.width + 'px';
            animatedLogo.style.height = heroRect.height + 'px';
            animatedLogo.style.zIndex = '1000';
            animatedLogo.style.transition = 'all 1.2s ease-in-out';
            animatedLogo.style.pointerEvents = 'none';
            document.body.appendChild(animatedLogo);

            heroLogo.style.opacity = '0';
            slideFrom.classList.add('logo-shrinking');

            if (overlay) {
                overlay.style.transition = 'opacity 0.6s ease-out';
                overlay.style.opacity = '0';
            }

            const slideToBackground = slideTo.querySelector('.slide-background');
            if (slideToBackground) {
                slideToBackground.style.opacity = '0';
            }
            slideTo.classList.add('logo-transition-in');
            slideTo.style.opacity = '1';
            slideTo.style.visibility = 'visible';

            setTimeout(() => {
                if (slideFromBackground) {
                    slideFromBackground.style.transition = 'opacity 1s ease-out';
                    slideFromBackground.style.opacity = '0';
                }
                if (slideToBackground) {
                    slideToBackground.style.transition = 'opacity 1s ease-in';
                    slideToBackground.style.opacity = '1';
                }
                animatedLogo.style.top = targetRect.top + 'px';
                animatedLogo.style.left = targetRect.left + 'px';
                animatedLogo.style.width = targetRect.width + 'px';
                animatedLogo.style.height = targetRect.height + 'px';
            }, 600);

            setTimeout(() => {
                slideTo.classList.add('content-fade-in');
            }, 1440);

            setTimeout(() => {
                animatedLogo.remove();
                heroLogo.style.opacity = '';
                if (overlay) {
                    overlay.style.transition = '';
                    overlay.style.opacity = '';
                }
                if (slideFromBackground) {
                    slideFromBackground.style.transition = '';
                    slideFromBackground.style.opacity = '';
                }
                const stb = slideTo.querySelector('.slide-background');
                if (stb) {
                    stb.style.transition = '';
                    stb.style.opacity = '';
                }
                performSlideChange(index);
                slideFrom.classList.remove('logo-shrinking');
                slideTo.classList.remove('logo-transition-in', 'content-fade-in');
                slideTo.style.opacity = '';
                slideTo.style.visibility = '';
            }, 1900);
        } else {
            performSlideChange(index);
        }
    }

    // Logo expand transition
    function playLogoExpandTransition(index) {
        const slideFrom = slides[currentSlide];
        const slideTo = slides[index];
        const smallLogo = slideFrom.querySelector('.corner-logo, .cesmii-logo-small');
        const targetLogo = slideTo.querySelector('.hero-logo img, .cesmii-hero-logo img');

        if (smallLogo && targetLogo) {
            const smallRect = smallLogo.getBoundingClientRect();
            const slideFromContent = slideFrom.querySelector('.slide-content');
            const slideToOverlay = slideTo.querySelector('.darker-overlay');
            const slideFromBackground = slideFrom.querySelector('.slide-background');
            const slideToBackground = slideTo.querySelector('.slide-background');

            slideTo.style.visibility = 'visible';
            slideTo.style.opacity = '0';
            const targetRect = targetLogo.getBoundingClientRect();
            slideTo.style.visibility = '';
            slideTo.style.opacity = '';

            const animatedLogo = smallLogo.cloneNode(true);
            animatedLogo.style.position = 'fixed';
            animatedLogo.style.top = smallRect.top + 'px';
            animatedLogo.style.left = smallRect.left + 'px';
            animatedLogo.style.width = smallRect.width + 'px';
            animatedLogo.style.height = smallRect.height + 'px';
            animatedLogo.style.zIndex = '1000';
            animatedLogo.style.transition = 'all 1.2s ease-in-out';
            animatedLogo.style.pointerEvents = 'none';
            document.body.appendChild(animatedLogo);

            smallLogo.style.opacity = '0';
            slideFrom.classList.add('logo-expanding');

            if (slideToOverlay) {
                slideToOverlay.style.opacity = '0';
            }

            slideTo.style.opacity = '1';
            slideTo.style.visibility = 'visible';
            slideTo.classList.add('logo-transition-in');
            if (slideToBackground) {
                slideToBackground.style.opacity = '0';
            }

            if (slideFromContent) {
                slideFromContent.style.transition = 'opacity 0.8s ease-out';
                slideFromContent.offsetHeight;
                slideFromContent.style.opacity = '0';
            }

            if (slideFromBackground) {
                slideFromBackground.style.transition = 'opacity 1s ease-out';
                slideFromBackground.style.opacity = '0';
            }
            if (slideToBackground) {
                slideToBackground.style.transition = 'opacity 1s ease-in';
                slideToBackground.style.opacity = '1';
            }

            animatedLogo.style.top = targetRect.top + 'px';
            animatedLogo.style.left = targetRect.left + 'px';
            animatedLogo.style.width = targetRect.width + 'px';
            animatedLogo.style.height = targetRect.height + 'px';

            setTimeout(() => {
                if (slideToOverlay) {
                    slideToOverlay.style.transition = 'opacity 2s ease-in';
                    slideToOverlay.style.opacity = '';
                }
                slideTo.classList.add('content-fade-in');
            }, 1200);

            setTimeout(() => {
                animatedLogo.remove();
                smallLogo.style.opacity = '';
                if (slideFromContent) {
                    slideFromContent.style.transition = '';
                    slideFromContent.style.opacity = '';
                }
                if (slideToOverlay) {
                    slideToOverlay.style.transition = '';
                }
                if (slideFromBackground) {
                    slideFromBackground.style.transition = '';
                    slideFromBackground.style.opacity = '';
                }
                if (slideToBackground) {
                    slideToBackground.style.transition = '';
                    slideToBackground.style.opacity = '';
                }
                performSlideChange(index);
                slideFrom.classList.remove('logo-expanding');
                slideTo.classList.remove('logo-transition-in', 'content-fade-in');
                slideTo.style.opacity = '';
                slideTo.style.visibility = '';
            }, 1900);
        } else {
            performSlideChange(index);
        }
    }

    // Crossfade transition
    function playBackgroundCrossfade(index) {
        const currentSlideEl = slides[currentSlide];
        const nextSlideEl = slides[index];

        nextSlideEl.style.transition = 'none';
        nextSlideEl.style.opacity = '1';
        nextSlideEl.style.visibility = 'visible';
        nextSlideEl.style.transform = 'scale(1)';
        nextSlideEl.style.zIndex = '1';
        currentSlideEl.style.zIndex = '2';

        nextSlideEl.offsetHeight;

        currentSlideEl.classList.add('crossfade-transition');
        currentSlideEl.offsetHeight;
        currentSlideEl.style.opacity = '0';

        setTimeout(() => {
            currentSlideEl.classList.remove('crossfade-transition');
            currentSlideEl.style.opacity = '';
            currentSlideEl.style.zIndex = '';
            nextSlideEl.style.transition = '';
            nextSlideEl.style.opacity = '';
            nextSlideEl.style.visibility = '';
            nextSlideEl.style.transform = '';
            nextSlideEl.style.zIndex = '';
            performSlideChange(index);
        }, 1000);
    }

    // Flip transition
    function playFlipTransition(index, flipOutDeg, flipInDeg) {
        const prevSlide = slides[currentSlide];
        const nextSlide = slides[index];

        prevSlide.style.transition = 'transform 0.8s ease-in-out';
        prevSlide.classList.remove('active');
        prevSlide.classList.add('prev');
        prevSlide.style.opacity = '1';
        prevSlide.style.visibility = 'visible';
        prevSlide.style.transform = `perspective(1500px) rotateY(${flipOutDeg}deg)`;

        setTimeout(() => {
            nextSlide.style.transition = 'none';
            nextSlide.style.transform = `perspective(1500px) rotateY(${flipInDeg}deg)`;
            nextSlide.style.opacity = '1';
            nextSlide.style.visibility = 'visible';
            nextSlide.classList.remove('next');
            nextSlide.classList.add('active');
            nextSlide.offsetHeight;
            nextSlide.style.transition = 'transform 0.8s ease-in-out';
            nextSlide.style.transform = 'perspective(1500px) rotateY(0deg)';
            currentSlide = index;
            navDots.forEach((dot, i) => {
                dot.classList.toggle('active', i === index);
            });
        }, 800);

        setTimeout(() => {
            prevSlide.style.opacity = '';
            prevSlide.style.visibility = '';
            prevSlide.style.transform = '';
            prevSlide.style.transition = '';
            nextSlide.style.opacity = '';
            nextSlide.style.visibility = '';
            nextSlide.style.transform = '';
            nextSlide.style.transition = '';
            isAnimating = false;
        }, 1700);
    }

    // Wipe transition
    function playWipeTransition(index) {
        const outgoingSlide = slides[currentSlide];
        const incomingSlide = slides[index];

        outgoingSlide.classList.add('wiping');

        setTimeout(() => {
            outgoingSlide.classList.add('fading');
            incomingSlide.classList.add('wiping-in');
            incomingSlide.style.opacity = '1';
            incomingSlide.style.visibility = 'visible';
            incomingSlide.style.transform = 'scale(1)';
        }, 500);

        setTimeout(() => {
            performSlideChange(index);
            outgoingSlide.classList.remove('wiping', 'fading');
            incomingSlide.classList.remove('wiping-in');
            incomingSlide.style.opacity = '';
            incomingSlide.style.visibility = '';
            incomingSlide.style.transform = '';
        }, 1000);
    }

    // Perform the actual slide change
    function performSlideChange(index) {
        const fromId = getCurrentSlideId();
        const targetId = getSlideId(index);

        // Call lifecycle callback: onSlideLeave
        if (SlideConfig.onSlideLeave) {
            SlideConfig.onSlideLeave(fromId, targetId);
        }

        // Update slides
        slides.forEach((slide, i) => {
            slide.classList.remove('active', 'prev', 'next');
            if (i === index) {
                slide.classList.add('active');
            } else if (i < index) {
                slide.classList.add('prev');
            } else {
                slide.classList.add('next');
            }
        });

        // Update navigation dots
        navDots.forEach((dot, i) => {
            dot.classList.toggle('active', i === index);
        });

        currentSlide = index;

        // Update URL hash for deep linking (slide number is 1-indexed for users)
        history.replaceState(null, '', `#${index + 1}`);

        // Hide scroll indicator after first navigation
        if (index > 0) {
            const scrollIndicator = document.querySelector('.scroll-indicator');
            if (scrollIndicator) {
                scrollIndicator.style.opacity = '0';
            }
        }

        // Call lifecycle callback: onSlideEnter
        if (SlideConfig.onSlideEnter) {
            SlideConfig.onSlideEnter(targetId);
        }

        setTimeout(() => {
            isAnimating = false;
        }, animationDuration);
    }

    // Helper: check if current slide is in a group
    function isInSlideGroup(slideIndex, groupName) {
        const slideId = slides[slideIndex]?.id;
        return slideGroups[groupName]?.includes(slideId) || false;
    }

    // Helper: get last slide ID in a group
    function getLastInGroup(groupName) {
        const group = slideGroups[groupName];
        return group ? group[group.length - 1] : null;
    }

    // Page turn transition
    function playPageTurnTransition(index) {
        const currentSlideEl = slides[currentSlide];
        const nextSlideEl = slides[index];
        const currentImage = currentSlideEl.querySelector('.book-page-image, .seuss-book-image');
        const nextImage = nextSlideEl.querySelector('.book-page-image, .seuss-book-image');

        if (!currentImage || !nextImage) {
            performSlideChange(index);
            return;
        }

        const currentRect = currentImage.getBoundingClientRect();
        const halfWidth = currentRect.width / 2;

        const container = document.createElement('div');
        container.className = 'page-turn-container';
        document.body.appendChild(container);

        // Left half (stays static)
        const leftHalf = document.createElement('div');
        leftHalf.style.position = 'fixed';
        leftHalf.style.top = currentRect.top + 'px';
        leftHalf.style.left = currentRect.left + 'px';
        leftHalf.style.width = halfWidth + 'px';
        leftHalf.style.height = currentRect.height + 'px';
        leftHalf.style.overflow = 'hidden';
        leftHalf.style.zIndex = '997';
        const leftImage = currentImage.cloneNode(true);
        leftImage.style.width = currentRect.width + 'px';
        leftImage.style.height = currentRect.height + 'px';
        leftImage.style.maxWidth = 'none';
        leftImage.style.maxHeight = 'none';
        leftImage.style.position = 'absolute';
        leftImage.style.left = '0';
        leftImage.style.top = '0';
        leftHalf.appendChild(leftImage);
        container.appendChild(leftHalf);

        // Right half of next image (visible behind turning page)
        const nextRightHalf = document.createElement('div');
        nextRightHalf.style.position = 'fixed';
        nextRightHalf.style.top = currentRect.top + 'px';
        nextRightHalf.style.left = (currentRect.left + halfWidth) + 'px';
        nextRightHalf.style.width = halfWidth + 'px';
        nextRightHalf.style.height = currentRect.height + 'px';
        nextRightHalf.style.overflow = 'hidden';
        nextRightHalf.style.zIndex = '998';
        const nextImageClone = nextImage.cloneNode(true);
        nextImageClone.style.width = currentRect.width + 'px';
        nextImageClone.style.height = currentRect.height + 'px';
        nextImageClone.style.maxWidth = 'none';
        nextImageClone.style.maxHeight = 'none';
        nextImageClone.style.position = 'absolute';
        nextImageClone.style.left = -halfWidth + 'px';
        nextImageClone.style.top = '0';
        nextRightHalf.appendChild(nextImageClone);
        container.appendChild(nextRightHalf);

        // Under-page shadow
        const underShadow = document.createElement('div');
        underShadow.className = 'page-under-shadow';
        underShadow.style.position = 'fixed';
        underShadow.style.top = currentRect.top + 'px';
        underShadow.style.left = (currentRect.left + halfWidth) + 'px';
        underShadow.style.width = halfWidth + 'px';
        underShadow.style.height = currentRect.height + 'px';
        underShadow.style.zIndex = '999';
        container.appendChild(underShadow);

        // Turning page wrapper
        const pageWrapper = document.createElement('div');
        pageWrapper.className = 'page-turn-page';
        pageWrapper.style.top = currentRect.top + 'px';
        pageWrapper.style.left = (currentRect.left + halfWidth) + 'px';
        pageWrapper.style.width = halfWidth + 'px';
        pageWrapper.style.height = currentRect.height + 'px';
        pageWrapper.style.zIndex = '1000';
        container.appendChild(pageWrapper);

        // Front of page
        const pageFront = document.createElement('div');
        pageFront.className = 'page-front';
        pageFront.style.overflow = 'hidden';
        const currentImageClone = currentImage.cloneNode(true);
        currentImageClone.style.width = currentRect.width + 'px';
        currentImageClone.style.height = currentRect.height + 'px';
        currentImageClone.style.maxWidth = 'none';
        currentImageClone.style.maxHeight = 'none';
        currentImageClone.style.position = 'absolute';
        currentImageClone.style.left = -halfWidth + 'px';
        currentImageClone.style.top = '0';
        pageFront.appendChild(currentImageClone);
        pageWrapper.appendChild(pageFront);

        // Back of page
        const pageBack = document.createElement('div');
        pageBack.className = 'page-back';
        pageBack.style.overflow = 'hidden';
        pageBack.style.background = 'none';
        const nextImageBack = nextImage.cloneNode(true);
        nextImageBack.style.width = currentRect.width + 'px';
        nextImageBack.style.height = currentRect.height + 'px';
        nextImageBack.style.maxWidth = 'none';
        nextImageBack.style.maxHeight = 'none';
        nextImageBack.style.position = 'absolute';
        nextImageBack.style.left = '0';
        nextImageBack.style.top = '0';
        pageBack.appendChild(nextImageBack);
        pageWrapper.appendChild(pageBack);

        // Shadow, fold, and curl effects
        const pageShadow = document.createElement('div');
        pageShadow.className = 'page-shadow';
        pageFront.appendChild(pageShadow);

        const pageFold = document.createElement('div');
        pageFold.className = 'page-fold';
        pageFront.appendChild(pageFold);

        const pageCurlHighlight = document.createElement('div');
        pageCurlHighlight.className = 'page-curl-highlight';
        pageFront.appendChild(pageCurlHighlight);

        currentImage.style.opacity = '0';

        setTimeout(() => {
            pageWrapper.classList.add('turning');
            underShadow.classList.add('visible');
            pageWrapper.style.transition = 'transform 1.2s cubic-bezier(0.645, 0.045, 0.355, 1)';
            pageWrapper.style.transform = 'rotateY(-180deg)';
        }, 50);

        setTimeout(() => {
            currentSlideEl.style.transition = 'none';
            nextSlideEl.style.transition = 'none';
            nextSlideEl.style.opacity = '1';
            nextSlideEl.style.visibility = 'visible';
            nextSlideEl.style.transform = 'scale(1)';
            currentSlideEl.style.opacity = '0';
            currentSlideEl.style.transform = 'scale(0.95)';
            nextSlideEl.offsetHeight;

            performSlideChange(index);
            currentImage.style.opacity = '';

            setTimeout(() => {
                container.remove();
                currentSlideEl.style.transition = '';
                nextSlideEl.style.transition = '';
                currentSlideEl.style.opacity = '';
                currentSlideEl.style.visibility = '';
                currentSlideEl.style.transform = '';
                nextSlideEl.style.opacity = '';
                nextSlideEl.style.visibility = '';
                nextSlideEl.style.transform = '';
            }, 50);
        }, 1300);
    }

    // Navigate to next slide
    function nextSlide() {
        if (currentSlide < slides.length - 1) {
            showSlide(currentSlide + 1);
        }
    }

    // Navigate to previous slide
    function prevSlide() {
        if (currentSlide > 0) {
            showSlide(currentSlide - 1);
        }
    }

    // Setup event listeners
    function setupEventListeners() {
        // Set tooltip labels for nav dots (1-based slide numbers)
        navDots.forEach((dot, i) => dot.setAttribute('data-label', `Slide ${i + 1}`));

        // Slide number navigation buffer
        let slideNumberBuffer = '';
        let slideNumberTimeout = null;

        function resetSlideNumberBuffer() {
            slideNumberBuffer = '';
            if (slideNumberTimeout) {
                clearTimeout(slideNumberTimeout);
                slideNumberTimeout = null;
            }
        }

        // Keyboard navigation
        document.addEventListener('keydown', (e) => {
            // Handle number keys for slide navigation
            if (e.key >= '0' && e.key <= '9') {
                e.preventDefault();
                slideNumberBuffer += e.key;
                if (slideNumberTimeout) clearTimeout(slideNumberTimeout);
                slideNumberTimeout = setTimeout(resetSlideNumberBuffer, 3000);
                return;
            }

            // Handle Enter to navigate to buffered slide number
            if (e.key === 'Enter' && slideNumberBuffer !== '') {
                e.preventDefault();
                const slideNum = parseInt(slideNumberBuffer, 10);
                if (slideNum >= 1 && slideNum <= slides.length) {
                    showSlide(slideNum - 1);
                }
                resetSlideNumberBuffer();
                return;
            }

            switch(e.key) {
                case 'ArrowRight':
                case 'ArrowDown':
                case ' ':
                case 'PageDown':
                    e.preventDefault();
                    nextSlide();
                    break;
                case 'ArrowLeft':
                case 'ArrowUp':
                case 'PageUp':
                    e.preventDefault();
                    prevSlide();
                    break;
                case 'Home':
                    e.preventDefault();
                    showSlide(0);
                    break;
                case 'End':
                    e.preventDefault();
                    showSlide(slides.length - 1);
                    break;
            }
        });

        // Navigation dot clicks
        navDots.forEach((dot, index) => {
            dot.addEventListener('click', () => {
                showSlide(index);
            });
        });

        // Click to advance
        const slideLinks = SlideConfig.slideLinks || {};

        slides.forEach((slide, index) => {
            slide.addEventListener('click', (e) => {
                if (e.target.closest('a, button, .nav-dot')) return;

                // Check if this slide has a link to open
                const currentId = slides[currentSlide]?.id;
                const isBackgroundClick = e.target.closest('.slide-background, .video-bg, .darker-overlay');
                if (slideLinks[currentId] && !isBackgroundClick) {
                    window.open(slideLinks[currentId], '_blank');
                    if (currentSlide < slides.length - 1) {
                        showSlide(currentSlide + 1);
                    }
                    return;
                }

                // Check if current slide is in a pageTurn group
                for (const [groupName, groupSlides] of Object.entries(slideGroups)) {
                    const groupTransition = SlideConfig.groupTransitions[groupName];
                    if (groupTransition === 'pageTurn') {
                        const slideId = slides[currentSlide]?.id;
                        const isInGroup = groupSlides.includes(slideId);
                        const isLast = slideId === groupSlides[groupSlides.length - 1];
                        if (isInGroup && !isLast && currentSlide < slides.length - 1) {
                            if (isAnimating) return;
                            isAnimating = true;
                            playPageTurnTransition(currentSlide + 1);
                            return;
                        }
                    }
                }

                // Click on left third = previous, right two-thirds = next
                const rect = slide.getBoundingClientRect();
                const clickX = e.clientX - rect.left;

                if (clickX < rect.width / 3) {
                    prevSlide();
                } else {
                    nextSlide();
                }
            });
        });
    }

    // Start the presentation
    init();

    // Preload images
    const images = document.querySelectorAll('img');
    images.forEach(img => {
        const src = img.getAttribute('src');
        if (src) {
            const preload = new Image();
            preload.src = src;
        }
    });

    console.log('Presentation Framework initialized');
});
