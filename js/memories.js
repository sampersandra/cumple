// Personaliza aquí los textos y los recuerdos. Las rutas siempre parten de la raíz del proyecto.
window.CONFIG = {
  music: {
    // Añade una pista propia, por ejemplo: "media/audio/nuestra-cancion.mp3"
    src: "",
    label: "Nuestra canción"
  },
  texts: {
    birthdayLetter: "Hoy celebro tu vida, pero también la suerte inmensa de compartir la mía contigo. Gracias por cada risa, cada abrazo y cada aventura; por hacer que lo cotidiano tenga algo especial y por ser mi lugar favorito. Ojalá este nuevo año te devuelva un poquito de toda la felicidad que tú me das.",
    birthdayHeadline: "FELIZ CUMPLEAÑOS, FELIPE ♡",
    birthdayClosing: "Te quiero. Y quiero seguir escribiendo esta historia contigo.",
    dreams: [
      { icon: "01", title: "Lugares por descubrir", note: "El próximo destino lo elegimos juntos." },
      { icon: "02", title: "Más días sin prisa", note: "De esos que se convierten en recuerdos." },
      { icon: "03", title: "Todo lo que venga", note: "Mientras sea contigo, me apunto." }
    ]
  }
};

// Las fechas de las fotografías se han tomado de los metadatos de los archivos.
// Los títulos son neutros: cámbialos por el lugar o la anécdota que solo vosotros conocéis.
window.MEMORIES = [
  {
    chapter: "beginning", title: "Un instante nuestro", description: "", date: "2024-07-28",
    type: "image", src: "media/photos/IMG_8511.jpeg", star: { x: 23, y: 29 }
  },
  {
    chapter: "beginning", title: "Un instante nuestro", description: "", date: "2024-07-29",
    type: "image", src: "media/photos/IMG_8590%202.jpeg", star: { x: 37, y: 66 }
  },
  {
    chapter: "adventures", title: "Un lugar para recordar", description: "", date: "2025-07-04",
    type: "image", src: "media/photos/IMG_4592.jpeg", star: { x: 67, y: 24 }
  },
  {
    chapter: "adventures", title: "Un día lejos de casa", description: "", date: "2025-09-06",
    type: "image", src: "media/photos/IMG_6104.jpeg", star: { x: 78, y: 53 }
  },
  {
    chapter: "adventures", title: "Una aventura más", description: "", date: "2026-02-22",
    type: "image", src: "media/photos/IMG_7553.jpeg", star: { x: 51, y: 42 }
  },
  {
    chapter: "adventures", title: "Contigo, en cualquier parte", description: "", date: "2026-11-26",
    type: "image", src: "media/photos/IMG_0679.jpeg", star: { x: 32, y: 51 }
  },
  {
    chapter: "fun", title: "Nosotros, en modo espontáneo", description: "", date: "2026-02-23",
    type: "image", src: "media/photos/IMG_7598.jpeg", star: { x: 82, y: 34 }
  },
  {
    chapter: "fun", title: "Risas que hablan por sí solas", description: "", date: "2026-11-28",
    type: "image", src: "media/photos/IMG_0706.jpeg", star: { x: 58, y: 72 }
  },
  {
    chapter: "heart", title: "Un momento para guardar", description: "", date: "2025-02-08",
    type: "image", src: "media/photos/IMG_2659.jpeg", star: { x: 17, y: 73 }
  },
  {
    chapter: "finale", title: "Una última foto para guardar", description: "", date: "2026-11-26",
    type: "image", src: "media/photos/IMG_0679.jpeg"
  },
  {
    chapter: "fun", title: "Un recuerdo en movimiento", description: "",
    type: "video", src: "media/videos/IMG_4369.MOV"
  },
  {
    chapter: "heart", title: "Otro instante para volver a vivir", description: "",
    type: "video", src: "media/videos/IMG_4653.MOV"
  },
  // Ejemplo de audio: { chapter: "heart", title: "Un mensaje para ti", description: "", date: "2026-12-03", type: "audio", src: "media/audio/mi-mensaje.mp3" }
  // Ejemplo de recuerdo con texto adicional: { chapter: "adventures", title: "Nuestro primer viaje", description: "Una anécdota vuestra.", date: "2024-06-15", type: "image", src: "media/photos/primer-viaje.jpg", note: "El detalle que nunca queremos olvidar." }
  // Ejemplo de foto final: { chapter: "finale", title: "Nuestro hoy", description: "", type: "image", src: "media/photos/foto-final.jpg" }
];
