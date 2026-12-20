const FAMILY_PHOTOS = [
  { fileName: '20241225_194745.jpg', width: 4000, height: 3000 },
  { fileName: '20241231_230045.jpg', width: 4000, height: 3000 },
  { fileName: '20250323_111945.jpg', width: 4000, height: 2252 },
  { fileName: '20250324_224116~2.jpg', width: 4000, height: 2252 },
  { fileName: 'PXL_20250615_153227575.BURST-01.COVER.jpg', width: 3072, height: 4080 },
  { fileName: 'PXL_20250824_030524475.BURST-01.COVER.jpg', width: 4032, height: 2268 },
  { fileName: 'PXL_20251004_181123730.jpg', width: 4032, height: 2268 },
  { fileName: 'PXL_20251004_181406340.MP.jpg', width: 3840, height: 2160 },
  { fileName: 'PXL_20251005_175557274.MP.jpg', width: 4032, height: 2268 },
  { fileName: 'PXL_20251005_222801654.jpg', width: 4032, height: 2268 },
  { fileName: 'PXL_20251006_021128163.jpg', width: 3840, height: 2160 },
  { fileName: 'PXL_20251006_145313250.MP~2.jpg', width: 2268, height: 1701 },
  { fileName: 'PXL_20251122_171302281.jpg', width: 3840, height: 2160 },
  { fileName: 'PXL_20251124_185247540.jpg', width: 3840, height: 2160 },
  { fileName: 'PXL_20260101_033336846.NIGHT.jpg', width: 3840, height: 2160 },
  { fileName: 'PXL_20260117_035116005.jpg', width: 4032, height: 2268 },
  { fileName: 'PXL_20260208_234429192.MP.jpg', width: 3840, height: 2160 },
  { fileName: 'PXL_20260210_015602874.MP.jpg', width: 3840, height: 2160 },
  { fileName: 'PXL_20260307_033659324.MP.jpg', width: 3840, height: 2160 },
  { fileName: 'PXL_20260603_023312406.jpg', width: 3840, height: 2160 },
  { fileName: 'PXL_20260620_151627104.MP.jpg', width: 3840, height: 2160 },
  { fileName: 'PXL_20260712_004503976.MP.jpg', width: 3840, height: 2160 },
  { fileName: 'PXL_20260715_224652353.jpg', width: 3840, height: 2160 },
  { fileName: 'PXL_20260801_211738640.MP.jpg', width: 3840, height: 2160 },
  { fileName: 'PXL_20261007_030033762.jpg', width: 3648, height: 2736 },
  { fileName: 'PXL_20261123_044911038.jpg', width: 3648, height: 2736 },
];

const SPANISH_MONTH_NAMES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

const KEY_NAVIGATION_DELTA = {
  ArrowLeft: -1,
  ArrowRight: 1,
};

const FILE_DATE_PATTERN = /(?:^|_)(\d{4})(\d{2})(\d{2})_/;
const DEFERRED_START_INDEX = 3;
const INITIAL_LAZY_IMAGE_INDEX = 2;
const EXIT_ANIMATION_TIMEOUT_MS = 2000;

let supportsDisplayTransition;

function getRandomUnit() {
  if (window.crypto?.getRandomValues) {
    const buffer = new Uint32Array(1);
    window.crypto.getRandomValues(buffer);
    return buffer[0] / 4294967296;
  }
  return Math.random();
}

function shufflePhotos(photos) {
  const shuffled = photos.slice();
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(getRandomUnit() * (index + 1));
    const current = shuffled[index];
    shuffled[index] = shuffled[swapIndex];
    shuffled[swapIndex] = current;
  }
  return shuffled;
}

function extractFormattedDateFromFileName(fileName) {
  const match = FILE_DATE_PATTERN.exec(fileName);
  if (!match) {
    return '';
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (typeof Temporal !== 'undefined') {
    const plainDate = Temporal.PlainDate.from({ year, month, day });
    return plainDate.toLocaleString('es-AR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  const monthName = SPANISH_MONTH_NAMES[month - 1];
  return monthName ? `${day} de ${monthName} de ${year}` : '';
}

function generatePolaroidTiltDegrees(index) {
  const direction = index % 2 === 0 ? -1 : 1;
  const magnitude = 0.7 + getRandomUnit() * 1.6;
  return Number((direction * magnitude).toFixed(2));
}

function buildPhotoPath(fileName) {
  return `img/${encodeURIComponent(fileName)}`;
}

function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) {
    return supportsDisplayTransition;
  }
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit() {
  return Boolean(window.CSS?.supports?.('overlay', 'auto')) && canTransitionDisplay();
}

async function closeTopLayer(element) {
  if (!element.open) {
    return;
  }
  if (!supportsTopLayerExit()) {
    element.setAttribute('data-closing', '');
    const animations = element.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((animation) => animation.finished)),
        new Promise((resolve) => setTimeout(resolve, EXIT_ANIMATION_TIMEOUT_MS)),
      ]);
    }
    if (!element.hasAttribute('data-closing')) {
      return;
    }
    element.removeAttribute('data-closing');
  }
  element.close();
}

function isPointerOutsideDialog(event, dialog) {
  const bounds = dialog.getBoundingClientRect();
  return (
    event.clientX < bounds.left ||
    event.clientX > bounds.right ||
    event.clientY < bounds.top ||
    event.clientY > bounds.bottom
  );
}

function createPolaroidItem(photo, index, onSelectPhoto) {
  const listItem = document.createElement('li');
  listItem.className = index >= DEFERRED_START_INDEX ? 'polaroid-item polaroid-deferred' : 'polaroid-item';

  const cardButton = document.createElement('button');
  cardButton.type = 'button';
  cardButton.className = 'polaroid-card';
  cardButton.style.setProperty('--polaroid-tilt', `${generatePolaroidTiltDegrees(index)}deg`);
  cardButton.setAttribute('aria-label', `Ampliar foto del ${photo.formattedDate}`);
  cardButton.addEventListener('click', () => onSelectPhoto(index));

  const leftKnot = document.createElement('span');
  leftKnot.className = 'polaroid-knot polaroid-knot-left';
  leftKnot.setAttribute('aria-hidden', 'true');

  const rightKnot = document.createElement('span');
  rightKnot.className = 'polaroid-knot polaroid-knot-right';
  rightKnot.setAttribute('aria-hidden', 'true');

  const photoFrame = document.createElement('span');
  photoFrame.className = 'polaroid-photo-frame';

  const image = document.createElement('img');
  image.className = 'polaroid-photo';
  image.src = buildPhotoPath(photo.fileName);
  image.alt = `Foto familiar del ${photo.formattedDate}`;
  image.decoding = 'async';
  image.width = photo.width;
  image.height = photo.height;

  if (index === 0) {
    image.fetchPriority = 'high';
  } else if (index >= INITIAL_LAZY_IMAGE_INDEX) {
    image.loading = 'lazy';
  }

  const dateLabel = document.createElement('span');
  dateLabel.className = 'polaroid-date';
  dateLabel.textContent = photo.formattedDate;

  photoFrame.appendChild(image);
  cardButton.append(leftKnot, rightKnot, photoFrame, dateLabel);
  listItem.appendChild(cardButton);
  return listItem;
}

function initializeGallery() {
  const polaroidList = document.getElementById('polaroid-list');
  const lightbox = document.getElementById('photo-lightbox');
  const lightboxImage = document.getElementById('lightbox-image');
  const lightboxDate = document.getElementById('lightbox-date');
  const lightboxCounter = document.getElementById('lightbox-counter');
  const closeButton = document.getElementById('lightbox-close-button');
  const prevButton = document.getElementById('lightbox-prev-button');
  const nextButton = document.getElementById('lightbox-next-button');

  const renderedPhotos = shufflePhotos(FAMILY_PHOTOS).map((photo) => ({
    ...photo,
    formattedDate: extractFormattedDateFromFileName(photo.fileName),
  }));

  let currentPhotoIndex = 0;

  function updateLightboxContent(index) {
    const totalPhotos = renderedPhotos.length;
    currentPhotoIndex = (index + totalPhotos) % totalPhotos;
    const selectedPhoto = renderedPhotos[currentPhotoIndex];
    lightboxImage.src = buildPhotoPath(selectedPhoto.fileName);
    lightboxImage.alt = `Foto familiar del ${selectedPhoto.formattedDate}`;
    lightboxDate.textContent = selectedPhoto.formattedDate;
    lightboxCounter.textContent = `${currentPhotoIndex + 1} / ${totalPhotos}`;
  }

  function openLightboxAt(index) {
    updateLightboxContent(index);
    if (!lightbox.open) {
      lightbox.showModal();
    }
  }

  function stepLightbox(delta) {
    updateLightboxContent(currentPhotoIndex + delta);
  }

  const fragment = document.createDocumentFragment();
  renderedPhotos.forEach((photo, index) => {
    fragment.appendChild(createPolaroidItem(photo, index, openLightboxAt));
  });
  polaroidList.appendChild(fragment);

  closeButton.addEventListener('click', () => closeTopLayer(lightbox));
  prevButton.addEventListener('click', () => stepLightbox(-1));
  nextButton.addEventListener('click', () => stepLightbox(1));

  lightbox.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeTopLayer(lightbox);
  });

  lightbox.addEventListener('close', () => {
    lightbox.returnValue = '';
  });

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    let pressedOutside = false;
    lightbox.addEventListener('pointerdown', (event) => {
      pressedOutside = isPointerOutsideDialog(event, lightbox);
    });
    lightbox.addEventListener('pointerup', (event) => {
      if (pressedOutside && isPointerOutsideDialog(event, lightbox)) {
        closeTopLayer(lightbox);
      }
    });
  }

  document.addEventListener('keydown', (event) => {
    if (!lightbox.open) {
      return;
    }
    const delta = KEY_NAVIGATION_DELTA[event.key];
    if (delta !== undefined) {
      event.preventDefault();
      stepLightbox(delta);
    }
  });
}

initializeGallery();
