
function WaveBackground({ color = '#447fa5', opacity = 0.15 }) {
  return (
    <svg
      viewBox="0 0 1440 650"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        opacity,
      }}
    >
      {Array.from({ length: 45 }, (_, i) => (
        <path
          key={i}
          d={`
            M -100 ${300 + i * 5}
            C 180 ${100 + i * 7},
              350 ${650 - i * 6},
              650 ${320 + i * 2}
            S 1050 ${-100 + i * 9},
              1540 ${250 + i * 5}
          `}
          fill="none"
          stroke={color}
          strokeWidth="0.8"
        />
      ))}
    </svg>
  )
}

export default WaveBackground
