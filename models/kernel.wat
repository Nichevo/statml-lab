;; Matrix times vectors, the one hot loop of js/tsfm-engine.js: out[t][r] = dot(w[r], x[t]) with 4-lane SIMD.
;; Compiled with wabt (wat2wasm) and embedded in the engine as base64.
(module
  (import "e" "m" (memory 1))
  (func (export "mul") (param $w i32) (param $x i32) (param $o i32) (param $n i32) (param $m i32) (param $t i32)
    (local $r i32) (local $i i32) (local $j i32) (local $end16 i32) (local $end i32) (local $s f32)
    (local $a v128) (local $b v128) (local $c v128) (local $d v128)
    (loop $T
      (local.set $i (local.get $w))
      (local.set $r (local.get $m))
      (loop $R
        (local.set $j (local.get $x))
        (local.set $end16 (i32.add (local.get $i) (i32.shl (i32.and (local.get $n) (i32.const -16)) (i32.const 2))))
        (local.set $end (i32.add (local.get $i) (i32.shl (local.get $n) (i32.const 2))))
        (local.set $a (v128.const f32x4 0 0 0 0)) (local.set $b (local.get $a)) (local.set $c (local.get $a)) (local.set $d (local.get $a))
        (block $done16 (loop $I
          (br_if $done16 (i32.ge_u (local.get $i) (local.get $end16)))
          (local.set $a (f32x4.add (local.get $a) (f32x4.mul (v128.load (local.get $i)) (v128.load (local.get $j)))))
          (local.set $b (f32x4.add (local.get $b) (f32x4.mul (v128.load offset=16 (local.get $i)) (v128.load offset=16 (local.get $j)))))
          (local.set $c (f32x4.add (local.get $c) (f32x4.mul (v128.load offset=32 (local.get $i)) (v128.load offset=32 (local.get $j)))))
          (local.set $d (f32x4.add (local.get $d) (f32x4.mul (v128.load offset=48 (local.get $i)) (v128.load offset=48 (local.get $j)))))
          (local.set $i (i32.add (local.get $i) (i32.const 64)))
          (local.set $j (i32.add (local.get $j) (i32.const 64)))
          (br $I)))
        (local.set $a (f32x4.add (f32x4.add (local.get $a) (local.get $b)) (f32x4.add (local.get $c) (local.get $d))))
        (local.set $s (f32.add (f32.add (f32x4.extract_lane 0 (local.get $a)) (f32x4.extract_lane 1 (local.get $a)))
                               (f32.add (f32x4.extract_lane 2 (local.get $a)) (f32x4.extract_lane 3 (local.get $a)))))
        (block $done (loop $K
          (br_if $done (i32.ge_u (local.get $i) (local.get $end)))
          (local.set $s (f32.add (local.get $s) (f32.mul (f32.load (local.get $i)) (f32.load (local.get $j)))))
          (local.set $i (i32.add (local.get $i) (i32.const 4)))
          (local.set $j (i32.add (local.get $j) (i32.const 4)))
          (br $K)))
        (f32.store (local.get $o) (local.get $s))
        (local.set $o (i32.add (local.get $o) (i32.const 4)))
        (br_if $R (local.tee $r (i32.sub (local.get $r) (i32.const 1)))))
      (local.set $x (i32.add (local.get $x) (i32.shl (local.get $n) (i32.const 2))))
      (br_if $T (local.tee $t (i32.sub (local.get $t) (i32.const 1)))))))
