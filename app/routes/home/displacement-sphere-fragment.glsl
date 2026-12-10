// Iridescent ceramic finish derived from Hamish Williams's displacement sphere.
uniform float lightTheme;
varying vec3 vViewPosition;
varying vec3 newPosition;
varying float noise;
varying vec3 surfaceNormal;

void main() {
  vec3 n = normalize(surfaceNormal);
  vec3 eye = normalize(vViewPosition);
  vec3 r = reflect(-eye, n);
  float edge = pow(1.0 - max(dot(n, eye), 0.0), 2.0);
  float fold = 0.5 + 0.5 * sin(noise * 13.0 + newPosition.y * 0.075);

  vec3 darkBase = mix(vec3(0.08, 0.08, 0.13), vec3(0.28, 0.24, 0.38), fold);
  vec3 lightBase = mix(vec3(0.76, 0.80, 0.86), vec3(0.92, 0.94, 0.97), fold);
  vec3 color = mix(darkBase, lightBase, lightTheme);

  float cool = smoothstep(0.18, 0.96, dot(r, normalize(vec3(-0.72, 0.48, 0.5))));
  float warm = smoothstep(0.05, 0.98, dot(r, normalize(vec3(0.68, 0.4, 0.42))));
  color += mix(vec3(0.28, 0.82, 0.92), vec3(0.16, 0.68, 0.80), lightTheme) * cool;
  color += mix(vec3(0.80, 0.34, 0.55), vec3(0.55, 0.38, 0.68), lightTheme) * warm * (1.0 - 0.35 * lightTheme);

  float ribbon = r.y + 0.22 * sin(3.5 * r.x + noise * 1.6);
  color += vec3(0.7, 0.88, 0.95) * exp(-9.0 * abs(ribbon - 0.23)) * mix(1.0, 0.45, lightTheme);
  color += vec3(0.54, 0.39, 0.68) * exp(-13.0 * abs(ribbon + 0.55)) * mix(1.0, 0.35, lightTheme);
  color += vec3(0.22, 0.56, 0.63) * edge * mix(1.0, 0.55, lightTheme);

  gl_FragColor = vec4(color / (0.88 + 0.30 * color), 1.0);
}
