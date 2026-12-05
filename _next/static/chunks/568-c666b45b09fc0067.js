"use strict";(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[568],{473:(t,e,i)=>{i.d(e,{G:()=>o});var n=i(7548),s=i(5339);n.fCn.line={worldUnits:{value:1},linewidth:{value:1},resolution:{value:new s.I9Y(1,1)},dashOffset:{value:0},dashScale:{value:1},dashSize:{value:1},gapSize:{value:1}},n.zkh.line={uniforms:s.LlO.merge([n.fCn.common,n.fCn.fog,n.fCn.line]),vertexShader:`
		#include <common>
		#include <color_pars_vertex>
		#include <fog_pars_vertex>
		#include <logdepthbuf_pars_vertex>
		#include <clipping_planes_pars_vertex>

		uniform float linewidth;
		uniform vec2 resolution;

		attribute vec3 instanceStart;
		attribute vec3 instanceEnd;

		attribute vec3 instanceColorStart;
		attribute vec3 instanceColorEnd;

		#ifdef WORLD_UNITS

			varying vec4 worldPos;
			varying vec3 worldStart;
			varying vec3 worldEnd;

			#ifdef USE_DASH

				varying vec2 vUv;

			#endif

		#else

			varying vec2 vUv;

		#endif

		#ifdef USE_DASH

			uniform float dashScale;
			attribute float instanceDistanceStart;
			attribute float instanceDistanceEnd;
			varying float vLineDistance;

		#endif

		void trimSegment( const in vec4 start, inout vec4 end ) {

			// trim end segment so it terminates between the camera plane and the near plane

			// conservative estimate of the near plane
			float a = projectionMatrix[ 2 ][ 2 ]; // 3nd entry in 3th column
			float b = projectionMatrix[ 3 ][ 2 ]; // 3nd entry in 4th column
			float nearEstimate = - 0.5 * b / a;

			float alpha = ( nearEstimate - start.z ) / ( end.z - start.z );

			end.xyz = mix( start.xyz, end.xyz, alpha );

		}

		void main() {

			#ifdef USE_COLOR

				vColor.xyz = ( position.y < 0.5 ) ? instanceColorStart : instanceColorEnd;

			#endif

			#ifdef USE_DASH

				vLineDistance = ( position.y < 0.5 ) ? dashScale * instanceDistanceStart : dashScale * instanceDistanceEnd;
				vUv = uv;

			#endif

			float aspect = resolution.x / resolution.y;

			// camera space
			vec4 start = modelViewMatrix * vec4( instanceStart, 1.0 );
			vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );

			#ifdef WORLD_UNITS

				worldStart = start.xyz;
				worldEnd = end.xyz;

			#else

				vUv = uv;

			#endif

			// special case for perspective projection, and segments that terminate either in, or behind, the camera plane
			// clearly the gpu firmware has a way of addressing this issue when projecting into ndc space
			// but we need to perform ndc-space calculations in the shader, so we must address this issue directly
			// perhaps there is a more elegant solution -- WestLangley

			bool perspective = ( projectionMatrix[ 2 ][ 3 ] == - 1.0 ); // 4th entry in the 3rd column

			if ( perspective ) {

				if ( start.z < 0.0 && end.z >= 0.0 ) {

					trimSegment( start, end );

				} else if ( end.z < 0.0 && start.z >= 0.0 ) {

					trimSegment( end, start );

				}

			}

			// clip space
			vec4 clipStart = projectionMatrix * start;
			vec4 clipEnd = projectionMatrix * end;

			// ndc space
			vec3 ndcStart = clipStart.xyz / clipStart.w;
			vec3 ndcEnd = clipEnd.xyz / clipEnd.w;

			// direction
			vec2 dir = ndcEnd.xy - ndcStart.xy;

			// account for clip-space aspect ratio
			dir.x *= aspect;
			dir = normalize( dir );

			#ifdef WORLD_UNITS

				vec3 worldDir = normalize( end.xyz - start.xyz );
				vec3 tmpFwd = normalize( mix( start.xyz, end.xyz, 0.5 ) );
				vec3 worldUp = normalize( cross( worldDir, tmpFwd ) );
				vec3 worldFwd = cross( worldDir, worldUp );
				worldPos = position.y < 0.5 ? start: end;

				// height offset
				float hw = linewidth * 0.5;
				worldPos.xyz += position.x < 0.0 ? hw * worldUp : - hw * worldUp;

				// don't extend the line if we're rendering dashes because we
				// won't be rendering the endcaps
				#ifndef USE_DASH

					// cap extension
					worldPos.xyz += position.y < 0.5 ? - hw * worldDir : hw * worldDir;

					// add width to the box
					worldPos.xyz += worldFwd * hw;

					// endcaps
					if ( position.y > 1.0 || position.y < 0.0 ) {

						worldPos.xyz -= worldFwd * 2.0 * hw;

					}

				#endif

				// project the worldpos
				vec4 clip = projectionMatrix * worldPos;

				// shift the depth of the projected points so the line
				// segments overlap neatly
				vec3 clipPose = ( position.y < 0.5 ) ? ndcStart : ndcEnd;
				clip.z = clipPose.z * clip.w;

			#else

				vec2 offset = vec2( dir.y, - dir.x );
				// undo aspect ratio adjustment
				dir.x /= aspect;
				offset.x /= aspect;

				// sign flip
				if ( position.x < 0.0 ) offset *= - 1.0;

				// endcaps
				if ( position.y < 0.0 ) {

					offset += - dir;

				} else if ( position.y > 1.0 ) {

					offset += dir;

				}

				// adjust for linewidth
				offset *= linewidth;

				// adjust for clip-space to screen-space conversion // maybe resolution should be based on viewport ...
				offset /= resolution.y;

				// select end
				vec4 clip = ( position.y < 0.5 ) ? clipStart : clipEnd;

				// back to clip space
				offset *= clip.w;

				clip.xy += offset;

			#endif

			gl_Position = clip;

			vec4 mvPosition = ( position.y < 0.5 ) ? start : end; // this is an approximation

			#include <logdepthbuf_vertex>
			#include <clipping_planes_vertex>
			#include <fog_vertex>

		}
		`,fragmentShader:`
		uniform vec3 diffuse;
		uniform float opacity;
		uniform float linewidth;

		#ifdef USE_DASH

			uniform float dashOffset;
			uniform float dashSize;
			uniform float gapSize;

		#endif

		varying float vLineDistance;

		#ifdef WORLD_UNITS

			varying vec4 worldPos;
			varying vec3 worldStart;
			varying vec3 worldEnd;

			#ifdef USE_DASH

				varying vec2 vUv;

			#endif

		#else

			varying vec2 vUv;

		#endif

		#include <common>
		#include <color_pars_fragment>
		#include <fog_pars_fragment>
		#include <logdepthbuf_pars_fragment>
		#include <clipping_planes_pars_fragment>

		vec2 closestLineToLine(vec3 p1, vec3 p2, vec3 p3, vec3 p4) {

			float mua;
			float mub;

			vec3 p13 = p1 - p3;
			vec3 p43 = p4 - p3;

			vec3 p21 = p2 - p1;

			float d1343 = dot( p13, p43 );
			float d4321 = dot( p43, p21 );
			float d1321 = dot( p13, p21 );
			float d4343 = dot( p43, p43 );
			float d2121 = dot( p21, p21 );

			float denom = d2121 * d4343 - d4321 * d4321;

			float numer = d1343 * d4321 - d1321 * d4343;

			mua = numer / denom;
			mua = clamp( mua, 0.0, 1.0 );
			mub = ( d1343 + d4321 * ( mua ) ) / d4343;
			mub = clamp( mub, 0.0, 1.0 );

			return vec2( mua, mub );

		}

		void main() {

			float alpha = opacity;
			vec4 diffuseColor = vec4( diffuse, alpha );

			#include <clipping_planes_fragment>

			#ifdef USE_DASH

				if ( vUv.y < - 1.0 || vUv.y > 1.0 ) discard; // discard endcaps

				if ( mod( vLineDistance + dashOffset, dashSize + gapSize ) > dashSize ) discard; // todo - FIX

			#endif

			#ifdef WORLD_UNITS

				// Find the closest points on the view ray and the line segment
				vec3 rayEnd = normalize( worldPos.xyz ) * 1e5;
				vec3 lineDir = worldEnd - worldStart;
				vec2 params = closestLineToLine( worldStart, worldEnd, vec3( 0.0, 0.0, 0.0 ), rayEnd );

				vec3 p1 = worldStart + lineDir * params.x;
				vec3 p2 = rayEnd * params.y;
				vec3 delta = p1 - p2;
				float len = length( delta );
				float norm = len / linewidth;

				#ifndef USE_DASH

					#ifdef USE_ALPHA_TO_COVERAGE

						float dnorm = fwidth( norm );
						alpha = 1.0 - smoothstep( 0.5 - dnorm, 0.5 + dnorm, norm );

					#else

						if ( norm > 0.5 ) {

							discard;

						}

					#endif

				#endif

			#else

				#ifdef USE_ALPHA_TO_COVERAGE

					// artifacts appear on some hardware if a derivative is taken within a conditional
					float a = vUv.x;
					float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
					float len2 = a * a + b * b;
					float dlen = fwidth( len2 );

					if ( abs( vUv.y ) > 1.0 ) {

						alpha = 1.0 - smoothstep( 1.0 - dlen, 1.0 + dlen, len2 );

					}

				#else

					if ( abs( vUv.y ) > 1.0 ) {

						float a = vUv.x;
						float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
						float len2 = a * a + b * b;

						if ( len2 > 1.0 ) discard;

					}

				#endif

			#endif

			#include <logdepthbuf_fragment>
			#include <color_fragment>

			gl_FragColor = vec4( diffuseColor.rgb, alpha );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>
			#include <fog_fragment>
			#include <premultiplied_alpha_fragment>

		}
		`};class o extends s.BKk{constructor(t){super({type:"LineMaterial",uniforms:s.LlO.clone(n.zkh.line.uniforms),vertexShader:n.zkh.line.vertexShader,fragmentShader:n.zkh.line.fragmentShader,clipping:!0}),this.isLineMaterial=!0,this.setValues(t)}get color(){return this.uniforms.diffuse.value}set color(t){this.uniforms.diffuse.value=t}get worldUnits(){return"WORLD_UNITS"in this.defines}set worldUnits(t){!0===t?this.defines.WORLD_UNITS="":delete this.defines.WORLD_UNITS}get linewidth(){return this.uniforms.linewidth.value}set linewidth(t){this.uniforms.linewidth&&(this.uniforms.linewidth.value=t)}get dashed(){return"USE_DASH"in this.defines}set dashed(t){!0===t!==this.dashed&&(this.needsUpdate=!0),!0===t?this.defines.USE_DASH="":delete this.defines.USE_DASH}get dashScale(){return this.uniforms.dashScale.value}set dashScale(t){this.uniforms.dashScale.value=t}get dashSize(){return this.uniforms.dashSize.value}set dashSize(t){this.uniforms.dashSize.value=t}get dashOffset(){return this.uniforms.dashOffset.value}set dashOffset(t){this.uniforms.dashOffset.value=t}get gapSize(){return this.uniforms.gapSize.value}set gapSize(t){this.uniforms.gapSize.value=t}get opacity(){return this.uniforms.opacity.value}set opacity(t){this.uniforms&&(this.uniforms.opacity.value=t)}get resolution(){return this.uniforms.resolution.value}set resolution(t){this.uniforms.resolution.value.copy(t)}get alphaToCoverage(){return"USE_ALPHA_TO_COVERAGE"in this.defines}set alphaToCoverage(t){this.defines&&(!0===t!==this.alphaToCoverage&&(this.needsUpdate=!0),!0===t?this.defines.USE_ALPHA_TO_COVERAGE="":delete this.defines.USE_ALPHA_TO_COVERAGE)}}},1375:(t,e,i)=>{i.r(e),i.d(e,{computeMikkTSpaceTangents:()=>s,computeMorphedAttributes:()=>m,deepCloneAttribute:()=>a,deinterleaveAttribute:()=>h,deinterleaveGeometry:()=>u,estimateBytesUsed:()=>c,interleaveAttributes:()=>l,mergeAttributes:()=>r,mergeGeometries:()=>o,mergeGroups:()=>f,mergeVertices:()=>d,toCreasedNormals:()=>g,toTrianglesDrawMode:()=>p});var n=i(5339);function s(t,e,i=!0){if(!e||!e.isReady)throw Error("BufferGeometryUtils: Initialized MikkTSpace library required.");if(!t.hasAttribute("position")||!t.hasAttribute("normal")||!t.hasAttribute("uv"))throw Error('BufferGeometryUtils: Tangents require "position", "normal", and "uv" attributes.');function o(t){if(t.normalized||t.isInterleavedBufferAttribute){let e=new Float32Array(t.count*t.itemSize);for(let i=0,n=0;i<t.count;i++)e[n++]=t.getX(i),e[n++]=t.getY(i),t.itemSize>2&&(e[n++]=t.getZ(i));return e}return t.array instanceof Float32Array?t.array:new Float32Array(t.array)}let r=t.index?t.toNonIndexed():t,a=e.generateTangents(o(r.attributes.position),o(r.attributes.normal),o(r.attributes.uv));if(i)for(let t=3;t<a.length;t+=4)a[t]*=-1;return r.setAttribute("tangent",new n.THS(a,4)),t!==r&&t.copy(r),t}function o(t,e=!1){let i=null!==t[0].index,s=new Set(Object.keys(t[0].attributes)),a=new Set(Object.keys(t[0].morphAttributes)),l={},h={},u=t[0].morphTargetsRelative,c=new n.LoY,d=0;for(let n=0;n<t.length;++n){let o=t[n],r=0;if(i!==(null!==o.index))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+n+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(let t in o.attributes){if(!s.has(t))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+n+'. All geometries must have compatible attributes; make sure "'+t+'" attribute exists among all geometries, or in none of them.'),null;void 0===l[t]&&(l[t]=[]),l[t].push(o.attributes[t]),r++}if(r!==s.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+n+". Make sure all geometries have the same number of attributes."),null;if(u!==o.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+n+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(let t in o.morphAttributes){if(!a.has(t))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+n+".  .morphAttributes must be consistent throughout all geometries."),null;void 0===h[t]&&(h[t]=[]),h[t].push(o.morphAttributes[t])}if(e){let t;if(i)t=o.index.count;else{if(void 0===o.attributes.position)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+n+". The geometry must have either an index or a position attribute"),null;t=o.attributes.position.count}c.addGroup(d,t,n),d+=t}}if(i){let e=0,i=[];for(let n=0;n<t.length;++n){let s=t[n].index;for(let t=0;t<s.count;++t)i.push(s.getX(t)+e);e+=t[n].attributes.position.count}c.setIndex(i)}for(let t in l){let e=r(l[t]);if(!e)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+t+" attribute."),null;c.setAttribute(t,e)}for(let t in h){let e=h[t][0].length;if(0===e)break;c.morphAttributes=c.morphAttributes||{},c.morphAttributes[t]=[];for(let i=0;i<e;++i){let e=[];for(let n=0;n<h[t].length;++n)e.push(h[t][n][i]);let n=r(e);if(!n)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+t+" morphAttribute."),null;c.morphAttributes[t].push(n)}}return c}function r(t){let e,i,s,o=-1,r=0;for(let n=0;n<t.length;++n){let a=t[n];if(void 0===e&&(e=a.array.constructor),e!==a.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(void 0===i&&(i=a.itemSize),i!==a.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(void 0===s&&(s=a.normalized),s!==a.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(-1===o&&(o=a.gpuType),o!==a.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;r+=a.count*i}let a=new e(r),l=new n.THS(a,i,s),h=0;for(let e=0;e<t.length;++e){let n=t[e];if(n.isInterleavedBufferAttribute){let t=h/i;for(let e=0,s=n.count;e<s;e++)for(let s=0;s<i;s++){let i=n.getComponent(e,s);l.setComponent(e+t,s,i)}}else a.set(n.array,h);h+=n.count*i}return void 0!==o&&(l.gpuType=o),l}function a(t){return t.isInstancedInterleavedBufferAttribute||t.isInterleavedBufferAttribute?h(t):t.isInstancedBufferAttribute?new n.uWO().copy(t):new n.THS().copy(t)}function l(t){let e,i=0,s=0;for(let n=0,o=t.length;n<o;++n){let o=t[n];if(void 0===e&&(e=o.array.constructor),e!==o.array.constructor)return console.error("AttributeBuffers of different types cannot be interleaved"),null;i+=o.array.length,s+=o.itemSize}let o=new n.eB$(new e(i),s),r=0,a=[],l=["getX","getY","getZ","getW"],h=["setX","setY","setZ","setW"];for(let e=0,i=t.length;e<i;e++){let i=t[e],s=i.itemSize,u=i.count,c=new n.eHs(o,s,r,i.normalized);a.push(c),r+=s;for(let t=0;t<u;t++)for(let e=0;e<s;e++)c[h[e]](t,i[l[e]](t))}return a}function h(t){let e,i=t.data.array.constructor,s=t.count,o=t.itemSize,r=t.normalized,a=new i(s*o);e=t.isInstancedInterleavedBufferAttribute?new n.uWO(a,o,r,t.meshPerAttribute):new n.THS(a,o,r);for(let i=0;i<s;i++)e.setX(i,t.getX(i)),o>=2&&e.setY(i,t.getY(i)),o>=3&&e.setZ(i,t.getZ(i)),o>=4&&e.setW(i,t.getW(i));return e}function u(t){let e=t.attributes,i=t.morphTargets,n=new Map;for(let t in e){let i=e[t];i.isInterleavedBufferAttribute&&(n.has(i)||n.set(i,h(i)),e[t]=n.get(i))}for(let t in i){let e=i[t];e.isInterleavedBufferAttribute&&(n.has(e)||n.set(e,h(e)),i[t]=n.get(e))}}function c(t){let e=0;for(let i in t.attributes){let n=t.getAttribute(i);e+=n.count*n.itemSize*n.array.BYTES_PER_ELEMENT}let i=t.getIndex();return e+(i?i.count*i.itemSize*i.array.BYTES_PER_ELEMENT:0)}function d(t,e=1e-4){e=Math.max(e,Number.EPSILON);let i={},n=t.getIndex(),s=t.getAttribute("position"),o=n?n.count:s.count,r=0,a=Object.keys(t.attributes),l={},h={},u=[],c=["getX","getY","getZ","getW"],p=["setX","setY","setZ","setW"];for(let e=0,i=a.length;e<i;e++){let i=a[e],n=t.attributes[i];l[i]=new n.constructor(new n.array.constructor(n.count*n.itemSize),n.itemSize,n.normalized);let s=t.morphAttributes[i];s&&(h[i]||(h[i]=[]),s.forEach((t,e)=>{let n=new t.array.constructor(t.count*t.itemSize);h[i][e]=new t.constructor(n,t.itemSize,t.normalized)}))}let m=.5*e,f=Math.pow(10,Math.log10(1/e)),g=m*f;for(let e=0;e<o;e++){let s=n?n.getX(e):e,o="";for(let e=0,i=a.length;e<i;e++){let i=a[e],n=t.getAttribute(i),r=n.itemSize;for(let t=0;t<r;t++)o+=`${~~(n[c[t]](s)*f+g)},`}if(o in i)u.push(i[o]);else{for(let e=0,i=a.length;e<i;e++){let i=a[e],n=t.getAttribute(i),o=t.morphAttributes[i],u=n.itemSize,d=l[i],m=h[i];for(let t=0;t<u;t++){let e=c[t],i=p[t];if(d[i](r,n[e](s)),o)for(let t=0,n=o.length;t<n;t++)m[t][i](r,o[t][e](s))}}i[o]=r,u.push(r),r++}}let _=t.clone();for(let e in t.attributes){let t=l[e];if(_.setAttribute(e,new t.constructor(t.array.slice(0,r*t.itemSize),t.itemSize,t.normalized)),e in h)for(let t=0;t<h[e].length;t++){let i=h[e][t];_.morphAttributes[e][t]=new i.constructor(i.array.slice(0,r*i.itemSize),i.itemSize,i.normalized)}}return _.setIndex(u),_}function p(t,e){if(e===n.RJ4)return console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles."),t;if(e!==n.rYR&&e!==n.O49)return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:",e),t;{let i=t.getIndex();if(null===i){let e=[],n=t.getAttribute("position");if(void 0===n)return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible."),t;for(let t=0;t<n.count;t++)e.push(t);t.setIndex(e),i=t.getIndex()}let s=i.count-2,o=[];if(e===n.rYR)for(let t=1;t<=s;t++)o.push(i.getX(0)),o.push(i.getX(t)),o.push(i.getX(t+1));else for(let t=0;t<s;t++)t%2==0?(o.push(i.getX(t)),o.push(i.getX(t+1)),o.push(i.getX(t+2))):(o.push(i.getX(t+2)),o.push(i.getX(t+1)),o.push(i.getX(t)));o.length/3!==s&&console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles.");let r=t.clone();return r.setIndex(o),r.clearGroups(),r}}function m(t){let e,i,s,o,r,a,l,h,u,c,d=new n.Pq0,p=new n.Pq0,m=new n.Pq0,f=new n.Pq0,g=new n.Pq0,_=new n.Pq0,y=new n.Pq0,b=new n.Pq0,v=new n.Pq0;function w(t,e,i,n,s,o,r,a){d.fromBufferAttribute(e,s),p.fromBufferAttribute(e,o),m.fromBufferAttribute(e,r);let l=t.morphTargetInfluences;if(i&&l){y.set(0,0,0),b.set(0,0,0),v.set(0,0,0);for(let t=0,e=i.length;t<e;t++){let e=l[t],a=i[t];0!==e&&(f.fromBufferAttribute(a,s),g.fromBufferAttribute(a,o),_.fromBufferAttribute(a,r),n?(y.addScaledVector(f,e),b.addScaledVector(g,e),v.addScaledVector(_,e)):(y.addScaledVector(f.sub(d),e),b.addScaledVector(g.sub(p),e),v.addScaledVector(_.sub(m),e)))}d.add(y),p.add(b),m.add(v)}t.isSkinnedMesh&&(t.applyBoneTransform(s,d),t.applyBoneTransform(o,p),t.applyBoneTransform(r,m)),a[3*s+0]=d.x,a[3*s+1]=d.y,a[3*s+2]=d.z,a[3*o+0]=p.x,a[3*o+1]=p.y,a[3*o+2]=p.z,a[3*r+0]=m.x,a[3*r+1]=m.y,a[3*r+2]=m.z}let S=t.geometry,E=t.material,x=S.index,P=S.attributes.position,A=S.morphAttributes.position,T=S.morphTargetsRelative,M=S.attributes.normal,D=S.morphAttributes.position,z=S.groups,R=S.drawRange,O=new Float32Array(P.count*P.itemSize),U=new Float32Array(M.count*M.itemSize);if(null!==x)if(Array.isArray(E))for(o=0,a=z.length;o<a;o++)for(u=Math.max((h=z[o]).start,R.start),c=Math.min(h.start+h.count,R.start+R.count),r=u,l=c;r<l;r+=3)e=x.getX(r),w(t,P,A,T,e,i=x.getX(r+1),s=x.getX(r+2),O),w(t,M,D,T,e,i,s,U);else for(u=Math.max(0,R.start),c=Math.min(x.count,R.start+R.count),o=u,a=c;o<a;o+=3)e=x.getX(o),w(t,P,A,T,e,i=x.getX(o+1),s=x.getX(o+2),O),w(t,M,D,T,e,i,s,U);else if(Array.isArray(E))for(o=0,a=z.length;o<a;o++)for(u=Math.max((h=z[o]).start,R.start),c=Math.min(h.start+h.count,R.start+R.count),r=u,l=c;r<l;r+=3)w(t,P,A,T,e=r,i=r+1,s=r+2,O),w(t,M,D,T,e,i,s,U);else for(u=Math.max(0,R.start),c=Math.min(P.count,R.start+R.count),o=u,a=c;o<a;o+=3)w(t,P,A,T,e=o,i=o+1,s=o+2,O),w(t,M,D,T,e,i,s,U);return{positionAttribute:P,normalAttribute:M,morphedPositionAttribute:new n.qtW(O,3),morphedNormalAttribute:new n.qtW(U,3)}}function f(t){if(0===t.groups.length)return console.warn("THREE.BufferGeometryUtils.mergeGroups(): No groups are defined. Nothing to merge."),t;let e=t.groups;if(e=e.sort((t,e)=>t.materialIndex!==e.materialIndex?t.materialIndex-e.materialIndex:t.start-e.start),null===t.getIndex()){let e=t.getAttribute("position"),i=[];for(let t=0;t<e.count;t+=3)i.push(t,t+1,t+2);t.setIndex(i)}let i=t.getIndex(),n=[];for(let t=0;t<e.length;t++){let s=e[t],o=s.start,r=o+s.count;for(let t=o;t<r;t++)n.push(i.getX(t))}t.dispose(),t.setIndex(n);let s=0;for(let t=0;t<e.length;t++){let i=e[t];i.start=s,s+=i.count}let o=e[0];t.groups=[o];for(let i=1;i<e.length;i++){let n=e[i];o.materialIndex===n.materialIndex?o.count+=n.count:(o=n,t.groups.push(o))}return t}function g(t,e=Math.PI/3){let i=Math.cos(e),s=(1+1e-10)*100,o=[new n.Pq0,new n.Pq0,new n.Pq0],r=new n.Pq0,a=new n.Pq0,l=new n.Pq0,h=new n.Pq0;function u(t){let e=~~(t.x*s),i=~~(t.y*s),n=~~(t.z*s);return`${e},${i},${n}`}let c=t.index?t.toNonIndexed():t,d=c.attributes.position,p={};for(let t=0,e=d.count/3;t<e;t++){let e=3*t,i=o[0].fromBufferAttribute(d,e+0),s=o[1].fromBufferAttribute(d,e+1),l=o[2].fromBufferAttribute(d,e+2);r.subVectors(l,s),a.subVectors(i,s);let h=new n.Pq0().crossVectors(r,a).normalize();for(let t=0;t<3;t++){let e=u(o[t]);e in p||(p[e]=[]),p[e].push(h)}}let m=new Float32Array(3*d.count),f=new n.THS(m,3,!1);for(let t=0,e=d.count/3;t<e;t++){let e=3*t,n=o[0].fromBufferAttribute(d,e+0),s=o[1].fromBufferAttribute(d,e+1),c=o[2].fromBufferAttribute(d,e+2);r.subVectors(c,s),a.subVectors(n,s),l.crossVectors(r,a).normalize();for(let t=0;t<3;t++){let n=p[u(o[t])];h.set(0,0,0);for(let t=0,e=n.length;t<e;t++){let e=n[t];l.dot(e)>i&&h.add(e)}h.normalize(),f.setXYZ(e+t,h.x,h.y,h.z)}}return c.setAttribute("normal",f),c}},4956:(t,e,i)=>{let n,s;i.d(e,{b:()=>S});var o=i(5339),r=i(5330),a=i(473);let l=new o.IUQ,h=new o.Pq0,u=new o.Pq0,c=new o.IUQ,d=new o.IUQ,p=new o.IUQ,m=new o.Pq0,f=new o.kn4,g=new o.cZY,_=new o.Pq0,y=new o.NRn,b=new o.iyt,v=new o.IUQ;function w(t,e,i){return v.set(0,0,-e,1).applyMatrix4(t.projectionMatrix),v.multiplyScalar(1/v.w),v.x=s/i.width,v.y=s/i.height,v.applyMatrix4(t.projectionMatrixInverse),v.multiplyScalar(1/v.w),Math.abs(Math.max(v.x,v.y))}class S extends o.eaF{constructor(t=new r.n,e=new a.G({color:0xffffff*Math.random()})){super(t,e),this.isLineSegments2=!0,this.type="LineSegments2"}computeLineDistances(){let t=this.geometry,e=t.attributes.instanceStart,i=t.attributes.instanceEnd,n=new Float32Array(2*e.count);for(let t=0,s=0,o=e.count;t<o;t++,s+=2)h.fromBufferAttribute(e,t),u.fromBufferAttribute(i,t),n[s]=0===s?0:n[s-1],n[s+1]=n[s]+h.distanceTo(u);let s=new o.LuO(n,2,1);return t.setAttribute("instanceDistanceStart",new o.eHs(s,1,0)),t.setAttribute("instanceDistanceEnd",new o.eHs(s,1,1)),this}raycast(t,e){let i,r,a=this.material.worldUnits,l=t.camera;null!==l||a||console.error('LineSegments2: "Raycaster.camera" needs to be set in order to raycast against LineSegments2 while worldUnits is set to false.');let h=void 0!==t.params.Line2&&t.params.Line2.threshold||0;n=t.ray;let u=this.matrixWorld,v=this.geometry,S=this.material;if(s=S.linewidth+h,null===v.boundingSphere&&v.computeBoundingSphere(),b.copy(v.boundingSphere).applyMatrix4(u),a)i=.5*s;else{let t=Math.max(l.near,b.distanceToPoint(n.origin));i=w(l,t,S.resolution)}if(b.radius+=i,!1!==n.intersectsSphere(b)){if(null===v.boundingBox&&v.computeBoundingBox(),y.copy(v.boundingBox).applyMatrix4(u),a)r=.5*s;else{let t=Math.max(l.near,y.distanceToPoint(n.origin));r=w(l,t,S.resolution)}y.expandByScalar(r),!1!==n.intersectsBox(y)&&(a?function(t,e){let i=t.matrixWorld,r=t.geometry,a=r.attributes.instanceStart,l=r.attributes.instanceEnd,h=Math.min(r.instanceCount,a.count);for(let r=0;r<h;r++){g.start.fromBufferAttribute(a,r),g.end.fromBufferAttribute(l,r),g.applyMatrix4(i);let h=new o.Pq0,u=new o.Pq0;n.distanceSqToSegment(g.start,g.end,u,h),u.distanceTo(h)<.5*s&&e.push({point:u,pointOnLine:h,distance:n.origin.distanceTo(u),object:t,face:null,faceIndex:r,uv:null,uv1:null})}}(this,e):function(t,e,i){let r=e.projectionMatrix,a=t.material.resolution,l=t.matrixWorld,h=t.geometry,u=h.attributes.instanceStart,y=h.attributes.instanceEnd,b=Math.min(h.instanceCount,u.count),v=-e.near;n.at(1,p),p.w=1,p.applyMatrix4(e.matrixWorldInverse),p.applyMatrix4(r),p.multiplyScalar(1/p.w),p.x*=a.x/2,p.y*=a.y/2,p.z=0,m.copy(p),f.multiplyMatrices(e.matrixWorldInverse,l);for(let e=0;e<b;e++){if(c.fromBufferAttribute(u,e),d.fromBufferAttribute(y,e),c.w=1,d.w=1,c.applyMatrix4(f),d.applyMatrix4(f),c.z>v&&d.z>v)continue;if(c.z>v){let t=c.z-d.z,e=(c.z-v)/t;c.lerp(d,e)}else if(d.z>v){let t=d.z-c.z,e=(d.z-v)/t;d.lerp(c,e)}c.applyMatrix4(r),d.applyMatrix4(r),c.multiplyScalar(1/c.w),d.multiplyScalar(1/d.w),c.x*=a.x/2,c.y*=a.y/2,d.x*=a.x/2,d.y*=a.y/2,g.start.copy(c),g.start.z=0,g.end.copy(d),g.end.z=0;let h=g.closestPointToPointParameter(m,!0);g.at(h,_);let p=o.cj9.lerp(c.z,d.z,h),b=p>=-1&&p<=1,w=m.distanceTo(_)<.5*s;if(b&&w){g.start.fromBufferAttribute(u,e),g.end.fromBufferAttribute(y,e),g.start.applyMatrix4(l),g.end.applyMatrix4(l);let s=new o.Pq0,r=new o.Pq0;n.distanceSqToSegment(g.start,g.end,r,s),i.push({point:r,pointOnLine:s,distance:n.origin.distanceTo(r),object:t,face:null,faceIndex:e,uv:null,uv1:null})}}}(this,l,e))}}onBeforeRender(t){let e=this.material.uniforms;e&&e.resolution&&(t.getViewport(l),this.material.uniforms.resolution.value.set(l.z,l.w))}}},5330:(t,e,i)=>{i.d(e,{n:()=>r});var n=i(5339);let s=new n.NRn,o=new n.Pq0;class r extends n.CmU{constructor(){super(),this.isLineSegmentsGeometry=!0,this.type="LineSegmentsGeometry",this.setIndex([0,2,1,2,3,1,2,4,3,4,5,3,4,6,5,6,7,5]),this.setAttribute("position",new n.qtW([-1,2,0,1,2,0,-1,1,0,1,1,0,-1,0,0,1,0,0,-1,-1,0,1,-1,0],3)),this.setAttribute("uv",new n.qtW([-1,2,1,2,-1,1,1,1,-1,-1,1,-1,-1,-2,1,-2],2))}applyMatrix4(t){let e=this.attributes.instanceStart,i=this.attributes.instanceEnd;return void 0!==e&&(e.applyMatrix4(t),i.applyMatrix4(t),e.needsUpdate=!0),null!==this.boundingBox&&this.computeBoundingBox(),null!==this.boundingSphere&&this.computeBoundingSphere(),this}setPositions(t){let e;t instanceof Float32Array?e=t:Array.isArray(t)&&(e=new Float32Array(t));let i=new n.LuO(e,6,1);return this.setAttribute("instanceStart",new n.eHs(i,3,0)),this.setAttribute("instanceEnd",new n.eHs(i,3,3)),this.instanceCount=this.attributes.instanceStart.count,this.computeBoundingBox(),this.computeBoundingSphere(),this}setColors(t){let e;t instanceof Float32Array?e=t:Array.isArray(t)&&(e=new Float32Array(t));let i=new n.LuO(e,6,1);return this.setAttribute("instanceColorStart",new n.eHs(i,3,0)),this.setAttribute("instanceColorEnd",new n.eHs(i,3,3)),this}fromWireframeGeometry(t){return this.setPositions(t.attributes.position.array),this}fromEdgesGeometry(t){return this.setPositions(t.attributes.position.array),this}fromMesh(t){return this.fromWireframeGeometry(new n.XJ7(t.geometry)),this}fromLineSegments(t){let e=t.geometry;return this.setPositions(e.attributes.position.array),this}computeBoundingBox(){null===this.boundingBox&&(this.boundingBox=new n.NRn);let t=this.attributes.instanceStart,e=this.attributes.instanceEnd;void 0!==t&&void 0!==e&&(this.boundingBox.setFromBufferAttribute(t),s.setFromBufferAttribute(e),this.boundingBox.union(s))}computeBoundingSphere(){null===this.boundingSphere&&(this.boundingSphere=new n.iyt),null===this.boundingBox&&this.computeBoundingBox();let t=this.attributes.instanceStart,e=this.attributes.instanceEnd;if(void 0!==t&&void 0!==e){let i=this.boundingSphere.center;this.boundingBox.getCenter(i);let n=0;for(let s=0,r=t.count;s<r;s++)o.fromBufferAttribute(t,s),n=Math.max(n,i.distanceToSquared(o)),o.fromBufferAttribute(e,s),n=Math.max(n,i.distanceToSquared(o));this.boundingSphere.radius=Math.sqrt(n),isNaN(this.boundingSphere.radius)&&console.error("THREE.LineSegmentsGeometry.computeBoundingSphere(): Computed radius is NaN. The instanced position data is likely to have NaN values.",this)}}toJSON(){}}},5833:(t,e,i)=>{i.d(e,{N:()=>p});var n=i(5339);let s={type:"change"},o={type:"start"},r={type:"end"},a=new n.RlV,l=new n.Zcv,h=Math.cos(70*n.cj9.DEG2RAD),u=new n.Pq0,c=2*Math.PI,d={NONE:-1,ROTATE:0,DOLLY:1,PAN:2,TOUCH_ROTATE:3,TOUCH_PAN:4,TOUCH_DOLLY_PAN:5,TOUCH_DOLLY_ROTATE:6};class p extends n.H2z{constructor(t,e=null){super(t,e),this.state=d.NONE,this.target=new n.Pq0,this.cursor=new n.Pq0,this.minDistance=0,this.maxDistance=1/0,this.minZoom=0,this.maxZoom=1/0,this.minTargetRadius=0,this.maxTargetRadius=1/0,this.minPolarAngle=0,this.maxPolarAngle=Math.PI,this.minAzimuthAngle=-1/0,this.maxAzimuthAngle=1/0,this.enableDamping=!1,this.dampingFactor=.05,this.enableZoom=!0,this.zoomSpeed=1,this.enableRotate=!0,this.rotateSpeed=1,this.keyRotateSpeed=1,this.enablePan=!0,this.panSpeed=1,this.screenSpacePanning=!0,this.keyPanSpeed=7,this.zoomToCursor=!1,this.autoRotate=!1,this.autoRotateSpeed=2,this.keys={LEFT:"ArrowLeft",UP:"ArrowUp",RIGHT:"ArrowRight",BOTTOM:"ArrowDown"},this.mouseButtons={LEFT:n.kBv.ROTATE,MIDDLE:n.kBv.DOLLY,RIGHT:n.kBv.PAN},this.touches={ONE:n.wtR.ROTATE,TWO:n.wtR.DOLLY_PAN},this.target0=this.target.clone(),this.position0=this.object.position.clone(),this.zoom0=this.object.zoom,this._domElementKeyEvents=null,this._lastPosition=new n.Pq0,this._lastQuaternion=new n.PTz,this._lastTargetPosition=new n.Pq0,this._quat=new n.PTz().setFromUnitVectors(t.up,new n.Pq0(0,1,0)),this._quatInverse=this._quat.clone().invert(),this._spherical=new n.YHV,this._sphericalDelta=new n.YHV,this._scale=1,this._panOffset=new n.Pq0,this._rotateStart=new n.I9Y,this._rotateEnd=new n.I9Y,this._rotateDelta=new n.I9Y,this._panStart=new n.I9Y,this._panEnd=new n.I9Y,this._panDelta=new n.I9Y,this._dollyStart=new n.I9Y,this._dollyEnd=new n.I9Y,this._dollyDelta=new n.I9Y,this._dollyDirection=new n.Pq0,this._mouse=new n.I9Y,this._performCursorZoom=!1,this._pointers=[],this._pointerPositions={},this._controlActive=!1,this._onPointerMove=f.bind(this),this._onPointerDown=m.bind(this),this._onPointerUp=g.bind(this),this._onContextMenu=E.bind(this),this._onMouseWheel=b.bind(this),this._onKeyDown=v.bind(this),this._onTouchStart=w.bind(this),this._onTouchMove=S.bind(this),this._onMouseDown=_.bind(this),this._onMouseMove=y.bind(this),this._interceptControlDown=x.bind(this),this._interceptControlUp=P.bind(this),null!==this.domElement&&this.connect(this.domElement),this.update()}connect(t){super.connect(t),this.domElement.addEventListener("pointerdown",this._onPointerDown),this.domElement.addEventListener("pointercancel",this._onPointerUp),this.domElement.addEventListener("contextmenu",this._onContextMenu),this.domElement.addEventListener("wheel",this._onMouseWheel,{passive:!1}),this.domElement.getRootNode().addEventListener("keydown",this._interceptControlDown,{passive:!0,capture:!0}),this.domElement.style.touchAction="none"}disconnect(){this.domElement.removeEventListener("pointerdown",this._onPointerDown),this.domElement.removeEventListener("pointermove",this._onPointerMove),this.domElement.removeEventListener("pointerup",this._onPointerUp),this.domElement.removeEventListener("pointercancel",this._onPointerUp),this.domElement.removeEventListener("wheel",this._onMouseWheel),this.domElement.removeEventListener("contextmenu",this._onContextMenu),this.stopListenToKeyEvents(),this.domElement.getRootNode().removeEventListener("keydown",this._interceptControlDown,{capture:!0}),this.domElement.style.touchAction="auto"}dispose(){this.disconnect()}getPolarAngle(){return this._spherical.phi}getAzimuthalAngle(){return this._spherical.theta}getDistance(){return this.object.position.distanceTo(this.target)}listenToKeyEvents(t){t.addEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=t}stopListenToKeyEvents(){null!==this._domElementKeyEvents&&(this._domElementKeyEvents.removeEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=null)}saveState(){this.target0.copy(this.target),this.position0.copy(this.object.position),this.zoom0=this.object.zoom}reset(){this.target.copy(this.target0),this.object.position.copy(this.position0),this.object.zoom=this.zoom0,this.object.updateProjectionMatrix(),this.dispatchEvent(s),this.update(),this.state=d.NONE}update(t=null){let e=this.object.position;u.copy(e).sub(this.target),u.applyQuaternion(this._quat),this._spherical.setFromVector3(u),this.autoRotate&&this.state===d.NONE&&this._rotateLeft(this._getAutoRotationAngle(t)),this.enableDamping?(this._spherical.theta+=this._sphericalDelta.theta*this.dampingFactor,this._spherical.phi+=this._sphericalDelta.phi*this.dampingFactor):(this._spherical.theta+=this._sphericalDelta.theta,this._spherical.phi+=this._sphericalDelta.phi);let i=this.minAzimuthAngle,o=this.maxAzimuthAngle;isFinite(i)&&isFinite(o)&&(i<-Math.PI?i+=c:i>Math.PI&&(i-=c),o<-Math.PI?o+=c:o>Math.PI&&(o-=c),i<=o?this._spherical.theta=Math.max(i,Math.min(o,this._spherical.theta)):this._spherical.theta=this._spherical.theta>(i+o)/2?Math.max(i,this._spherical.theta):Math.min(o,this._spherical.theta)),this._spherical.phi=Math.max(this.minPolarAngle,Math.min(this.maxPolarAngle,this._spherical.phi)),this._spherical.makeSafe(),!0===this.enableDamping?this.target.addScaledVector(this._panOffset,this.dampingFactor):this.target.add(this._panOffset),this.target.sub(this.cursor),this.target.clampLength(this.minTargetRadius,this.maxTargetRadius),this.target.add(this.cursor);let r=!1;if(this.zoomToCursor&&this._performCursorZoom||this.object.isOrthographicCamera)this._spherical.radius=this._clampDistance(this._spherical.radius);else{let t=this._spherical.radius;this._spherical.radius=this._clampDistance(this._spherical.radius*this._scale),r=t!=this._spherical.radius}if(u.setFromSpherical(this._spherical),u.applyQuaternion(this._quatInverse),e.copy(this.target).add(u),this.object.lookAt(this.target),!0===this.enableDamping?(this._sphericalDelta.theta*=1-this.dampingFactor,this._sphericalDelta.phi*=1-this.dampingFactor,this._panOffset.multiplyScalar(1-this.dampingFactor)):(this._sphericalDelta.set(0,0,0),this._panOffset.set(0,0,0)),this.zoomToCursor&&this._performCursorZoom){let t=null;if(this.object.isPerspectiveCamera){let e=u.length();t=this._clampDistance(e*this._scale);let i=e-t;this.object.position.addScaledVector(this._dollyDirection,i),this.object.updateMatrixWorld(),r=!!i}else if(this.object.isOrthographicCamera){let e=new n.Pq0(this._mouse.x,this._mouse.y,0);e.unproject(this.object);let i=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),this.object.updateProjectionMatrix(),r=i!==this.object.zoom;let s=new n.Pq0(this._mouse.x,this._mouse.y,0);s.unproject(this.object),this.object.position.sub(s).add(e),this.object.updateMatrixWorld(),t=u.length()}else console.warn("WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled."),this.zoomToCursor=!1;null!==t&&(this.screenSpacePanning?this.target.set(0,0,-1).transformDirection(this.object.matrix).multiplyScalar(t).add(this.object.position):(a.origin.copy(this.object.position),a.direction.set(0,0,-1).transformDirection(this.object.matrix),Math.abs(this.object.up.dot(a.direction))<h?this.object.lookAt(this.target):(l.setFromNormalAndCoplanarPoint(this.object.up,this.target),a.intersectPlane(l,this.target))))}else if(this.object.isOrthographicCamera){let t=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),t!==this.object.zoom&&(this.object.updateProjectionMatrix(),r=!0)}return this._scale=1,this._performCursorZoom=!1,!!(r||this._lastPosition.distanceToSquared(this.object.position)>1e-6||8*(1-this._lastQuaternion.dot(this.object.quaternion))>1e-6||this._lastTargetPosition.distanceToSquared(this.target)>1e-6)&&(this.dispatchEvent(s),this._lastPosition.copy(this.object.position),this._lastQuaternion.copy(this.object.quaternion),this._lastTargetPosition.copy(this.target),!0)}_getAutoRotationAngle(t){return null!==t?c/60*this.autoRotateSpeed*t:c/60/60*this.autoRotateSpeed}_getZoomScale(t){let e=Math.abs(.01*t);return Math.pow(.95,this.zoomSpeed*e)}_rotateLeft(t){this._sphericalDelta.theta-=t}_rotateUp(t){this._sphericalDelta.phi-=t}_panLeft(t,e){u.setFromMatrixColumn(e,0),u.multiplyScalar(-t),this._panOffset.add(u)}_panUp(t,e){!0===this.screenSpacePanning?u.setFromMatrixColumn(e,1):(u.setFromMatrixColumn(e,0),u.crossVectors(this.object.up,u)),u.multiplyScalar(t),this._panOffset.add(u)}_pan(t,e){let i=this.domElement;if(this.object.isPerspectiveCamera){let n=this.object.position;u.copy(n).sub(this.target);let s=u.length();s*=Math.tan(this.object.fov/2*Math.PI/180),this._panLeft(2*t*s/i.clientHeight,this.object.matrix),this._panUp(2*e*s/i.clientHeight,this.object.matrix)}else this.object.isOrthographicCamera?(this._panLeft(t*(this.object.right-this.object.left)/this.object.zoom/i.clientWidth,this.object.matrix),this._panUp(e*(this.object.top-this.object.bottom)/this.object.zoom/i.clientHeight,this.object.matrix)):(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - pan disabled."),this.enablePan=!1)}_dollyOut(t){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale/=t:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_dollyIn(t){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale*=t:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_updateZoomParameters(t,e){if(!this.zoomToCursor)return;this._performCursorZoom=!0;let i=this.domElement.getBoundingClientRect(),n=t-i.left,s=e-i.top,o=i.width,r=i.height;this._mouse.x=n/o*2-1,this._mouse.y=-(s/r*2)+1,this._dollyDirection.set(this._mouse.x,this._mouse.y,1).unproject(this.object).sub(this.object.position).normalize()}_clampDistance(t){return Math.max(this.minDistance,Math.min(this.maxDistance,t))}_handleMouseDownRotate(t){this._rotateStart.set(t.clientX,t.clientY)}_handleMouseDownDolly(t){this._updateZoomParameters(t.clientX,t.clientX),this._dollyStart.set(t.clientX,t.clientY)}_handleMouseDownPan(t){this._panStart.set(t.clientX,t.clientY)}_handleMouseMoveRotate(t){this._rotateEnd.set(t.clientX,t.clientY),this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);let e=this.domElement;this._rotateLeft(c*this._rotateDelta.x/e.clientHeight),this._rotateUp(c*this._rotateDelta.y/e.clientHeight),this._rotateStart.copy(this._rotateEnd),this.update()}_handleMouseMoveDolly(t){this._dollyEnd.set(t.clientX,t.clientY),this._dollyDelta.subVectors(this._dollyEnd,this._dollyStart),this._dollyDelta.y>0?this._dollyOut(this._getZoomScale(this._dollyDelta.y)):this._dollyDelta.y<0&&this._dollyIn(this._getZoomScale(this._dollyDelta.y)),this._dollyStart.copy(this._dollyEnd),this.update()}_handleMouseMovePan(t){this._panEnd.set(t.clientX,t.clientY),this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd),this.update()}_handleMouseWheel(t){this._updateZoomParameters(t.clientX,t.clientY),t.deltaY<0?this._dollyIn(this._getZoomScale(t.deltaY)):t.deltaY>0&&this._dollyOut(this._getZoomScale(t.deltaY)),this.update()}_handleKeyDown(t){let e=!1;switch(t.code){case this.keys.UP:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateUp(c*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,this.keyPanSpeed),e=!0;break;case this.keys.BOTTOM:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateUp(-c*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,-this.keyPanSpeed),e=!0;break;case this.keys.LEFT:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateLeft(c*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(this.keyPanSpeed,0),e=!0;break;case this.keys.RIGHT:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateLeft(-c*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(-this.keyPanSpeed,0),e=!0}e&&(t.preventDefault(),this.update())}_handleTouchStartRotate(t){if(1===this._pointers.length)this._rotateStart.set(t.pageX,t.pageY);else{let e=this._getSecondPointerPosition(t),i=.5*(t.pageX+e.x),n=.5*(t.pageY+e.y);this._rotateStart.set(i,n)}}_handleTouchStartPan(t){if(1===this._pointers.length)this._panStart.set(t.pageX,t.pageY);else{let e=this._getSecondPointerPosition(t),i=.5*(t.pageX+e.x),n=.5*(t.pageY+e.y);this._panStart.set(i,n)}}_handleTouchStartDolly(t){let e=this._getSecondPointerPosition(t),i=t.pageX-e.x,n=t.pageY-e.y,s=Math.sqrt(i*i+n*n);this._dollyStart.set(0,s)}_handleTouchStartDollyPan(t){this.enableZoom&&this._handleTouchStartDolly(t),this.enablePan&&this._handleTouchStartPan(t)}_handleTouchStartDollyRotate(t){this.enableZoom&&this._handleTouchStartDolly(t),this.enableRotate&&this._handleTouchStartRotate(t)}_handleTouchMoveRotate(t){if(1==this._pointers.length)this._rotateEnd.set(t.pageX,t.pageY);else{let e=this._getSecondPointerPosition(t),i=.5*(t.pageX+e.x),n=.5*(t.pageY+e.y);this._rotateEnd.set(i,n)}this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);let e=this.domElement;this._rotateLeft(c*this._rotateDelta.x/e.clientHeight),this._rotateUp(c*this._rotateDelta.y/e.clientHeight),this._rotateStart.copy(this._rotateEnd)}_handleTouchMovePan(t){if(1===this._pointers.length)this._panEnd.set(t.pageX,t.pageY);else{let e=this._getSecondPointerPosition(t),i=.5*(t.pageX+e.x),n=.5*(t.pageY+e.y);this._panEnd.set(i,n)}this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd)}_handleTouchMoveDolly(t){let e=this._getSecondPointerPosition(t),i=t.pageX-e.x,n=t.pageY-e.y,s=Math.sqrt(i*i+n*n);this._dollyEnd.set(0,s),this._dollyDelta.set(0,Math.pow(this._dollyEnd.y/this._dollyStart.y,this.zoomSpeed)),this._dollyOut(this._dollyDelta.y),this._dollyStart.copy(this._dollyEnd);let o=(t.pageX+e.x)*.5,r=(t.pageY+e.y)*.5;this._updateZoomParameters(o,r)}_handleTouchMoveDollyPan(t){this.enableZoom&&this._handleTouchMoveDolly(t),this.enablePan&&this._handleTouchMovePan(t)}_handleTouchMoveDollyRotate(t){this.enableZoom&&this._handleTouchMoveDolly(t),this.enableRotate&&this._handleTouchMoveRotate(t)}_addPointer(t){this._pointers.push(t.pointerId)}_removePointer(t){delete this._pointerPositions[t.pointerId];for(let e=0;e<this._pointers.length;e++)if(this._pointers[e]==t.pointerId)return void this._pointers.splice(e,1)}_isTrackingPointer(t){for(let e=0;e<this._pointers.length;e++)if(this._pointers[e]==t.pointerId)return!0;return!1}_trackPointer(t){let e=this._pointerPositions[t.pointerId];void 0===e&&(e=new n.I9Y,this._pointerPositions[t.pointerId]=e),e.set(t.pageX,t.pageY)}_getSecondPointerPosition(t){let e=t.pointerId===this._pointers[0]?this._pointers[1]:this._pointers[0];return this._pointerPositions[e]}_customWheelEvent(t){let e=t.deltaMode,i={clientX:t.clientX,clientY:t.clientY,deltaY:t.deltaY};switch(e){case 1:i.deltaY*=16;break;case 2:i.deltaY*=100}return t.ctrlKey&&!this._controlActive&&(i.deltaY*=10),i}}function m(t){!1!==this.enabled&&(0===this._pointers.length&&(this.domElement.setPointerCapture(t.pointerId),this.domElement.addEventListener("pointermove",this._onPointerMove),this.domElement.addEventListener("pointerup",this._onPointerUp)),this._isTrackingPointer(t)||(this._addPointer(t),"touch"===t.pointerType?this._onTouchStart(t):this._onMouseDown(t)))}function f(t){!1!==this.enabled&&("touch"===t.pointerType?this._onTouchMove(t):this._onMouseMove(t))}function g(t){switch(this._removePointer(t),this._pointers.length){case 0:this.domElement.releasePointerCapture(t.pointerId),this.domElement.removeEventListener("pointermove",this._onPointerMove),this.domElement.removeEventListener("pointerup",this._onPointerUp),this.dispatchEvent(r),this.state=d.NONE;break;case 1:let e=this._pointers[0],i=this._pointerPositions[e];this._onTouchStart({pointerId:e,pageX:i.x,pageY:i.y})}}function _(t){let e;switch(t.button){case 0:e=this.mouseButtons.LEFT;break;case 1:e=this.mouseButtons.MIDDLE;break;case 2:e=this.mouseButtons.RIGHT;break;default:e=-1}switch(e){case n.kBv.DOLLY:if(!1===this.enableZoom)return;this._handleMouseDownDolly(t),this.state=d.DOLLY;break;case n.kBv.ROTATE:if(t.ctrlKey||t.metaKey||t.shiftKey){if(!1===this.enablePan)return;this._handleMouseDownPan(t),this.state=d.PAN}else{if(!1===this.enableRotate)return;this._handleMouseDownRotate(t),this.state=d.ROTATE}break;case n.kBv.PAN:if(t.ctrlKey||t.metaKey||t.shiftKey){if(!1===this.enableRotate)return;this._handleMouseDownRotate(t),this.state=d.ROTATE}else{if(!1===this.enablePan)return;this._handleMouseDownPan(t),this.state=d.PAN}break;default:this.state=d.NONE}this.state!==d.NONE&&this.dispatchEvent(o)}function y(t){switch(this.state){case d.ROTATE:if(!1===this.enableRotate)return;this._handleMouseMoveRotate(t);break;case d.DOLLY:if(!1===this.enableZoom)return;this._handleMouseMoveDolly(t);break;case d.PAN:if(!1===this.enablePan)return;this._handleMouseMovePan(t)}}function b(t){!1!==this.enabled&&!1!==this.enableZoom&&this.state===d.NONE&&(t.preventDefault(),this.dispatchEvent(o),this._handleMouseWheel(this._customWheelEvent(t)),this.dispatchEvent(r))}function v(t){!1!==this.enabled&&this._handleKeyDown(t)}function w(t){switch(this._trackPointer(t),this._pointers.length){case 1:switch(this.touches.ONE){case n.wtR.ROTATE:if(!1===this.enableRotate)return;this._handleTouchStartRotate(t),this.state=d.TOUCH_ROTATE;break;case n.wtR.PAN:if(!1===this.enablePan)return;this._handleTouchStartPan(t),this.state=d.TOUCH_PAN;break;default:this.state=d.NONE}break;case 2:switch(this.touches.TWO){case n.wtR.DOLLY_PAN:if(!1===this.enableZoom&&!1===this.enablePan)return;this._handleTouchStartDollyPan(t),this.state=d.TOUCH_DOLLY_PAN;break;case n.wtR.DOLLY_ROTATE:if(!1===this.enableZoom&&!1===this.enableRotate)return;this._handleTouchStartDollyRotate(t),this.state=d.TOUCH_DOLLY_ROTATE;break;default:this.state=d.NONE}break;default:this.state=d.NONE}this.state!==d.NONE&&this.dispatchEvent(o)}function S(t){switch(this._trackPointer(t),this.state){case d.TOUCH_ROTATE:if(!1===this.enableRotate)return;this._handleTouchMoveRotate(t),this.update();break;case d.TOUCH_PAN:if(!1===this.enablePan)return;this._handleTouchMovePan(t),this.update();break;case d.TOUCH_DOLLY_PAN:if(!1===this.enableZoom&&!1===this.enablePan)return;this._handleTouchMoveDollyPan(t),this.update();break;case d.TOUCH_DOLLY_ROTATE:if(!1===this.enableZoom&&!1===this.enableRotate)return;this._handleTouchMoveDollyRotate(t),this.update();break;default:this.state=d.NONE}}function E(t){!1!==this.enabled&&t.preventDefault()}function x(t){"Control"===t.key&&(this._controlActive=!0,this.domElement.getRootNode().addEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}function P(t){"Control"===t.key&&(this._controlActive=!1,this.domElement.getRootNode().removeEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}}}]);