#!/usr/bin/env python3
"""
AI/TRAIN_LORA_BLOCKS.PY — Entrenamiento LoRA Reanudable por Bloques Cortos
Kora-Mind (PhasorLang v2 — Ruta C Híbrida para Escritorio y Celular)

Diseñado específicamente para entrenar en sesiones cortas (10-20 min) y apagar:
  - Guarda checkpoint automático cada `--save_steps` pasos.
  - Al volver a ejecutar otro día, detecta el último checkpoint en `--out_dir`
    y reanuda exactamente donde quedó (`resume_from_checkpoint=True`).
  - Funciona tanto en GPU gratuita (Google Colab / Kaggle T4 16GB: ~15 min)
    como en GPU NVIDIA local o CPU (más lento, pero igual reanudable por bloques).

Uso rápido (ej. con Qwen2.5-1.5B-Instruct o Gemma-3-1B):
  python ai/train_lora_blocks.py --model Qwen/Qwen2.5-1.5B-Instruct --steps_this_block 60
"""

import argparse
import glob
import json
import os


def load_sft_jsonl(path):
    rows = []
    with open(path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            obj = json.loads(line)
            msgs = obj.get("messages", [])
            text = ""
            for m in msgs:
                role = m.get("role", "user")
                content = m.get("content", "")
                text += f"<|im_start|>{role}\n{content}<|im_end|>\n"
            rows.append({"text": text})
    return rows


def find_latest_checkpoint(out_dir):
    ckpts = sorted(glob.glob(os.path.join(out_dir, "checkpoint-*")), key=os.path.getmtime)
    return ckpts[-1] if ckpts else None


def main():
    parser = argparse.ArgumentParser(description="Kora-Mind LoRA Block Trainer (Resumable)")
    parser.add_argument("--model", default="Qwen/Qwen2.5-1.5B-Instruct", help="Base open SLM (1B-3B)")
    parser.add_argument("--dataset", default="ai/datasets/kora_mind_sft.jsonl", help="SFT JSONL path")
    parser.add_argument("--out_dir", default="ai/checkpoints/kora_mind_lora", help="Checkpoint dir")
    parser.add_argument("--steps_this_block", type=int, default=60, help="Steps to run in this session")
    parser.add_argument("--save_steps", type=int, default=20, help="Checkpoint interval")
    parser.add_argument("--lr", type=float, default=2e-4, help="Learning rate")
    parser.add_argument("--dry_run", action="store_true", help="Validate dataset & config without PyTorch")
    args = parser.parse_args()

    rows = load_sft_jsonl(args.dataset)
    print(f"[Kora-Mind] Dataset cargado: {len(rows)} ejemplos desde {args.dataset}")
    latest_ckpt = find_latest_checkpoint(args.out_dir)
    print(f"[Kora-Mind] Checkpoint previo detectado: {latest_ckpt or 'Ninguno (inicio limpio)'}")

    if args.dry_run:
        print("[Kora-Mind] DRY-RUN OK. Config lista para GPU gratuita (Colab/Kaggle) o local.")
        return

    # Importaciones pesadas solo cuando se ejecuta entrenamiento real
    import torch
    from datasets import Dataset
    from peft import LoraConfig, get_peft_model
    from transformers import AutoModelForCausalLM, AutoTokenizer, Trainer, TrainingArguments

    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"[Kora-Mind] Dispositivo activo: {device.upper()} | Modelo base: {args.model}")

    tokenizer = AutoTokenizer.from_pretrained(args.model)
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token

    dtype = torch.float16 if device == "cuda" else torch.float32
    model = AutoModelForCausalLM.from_pretrained(args.model, torch_dtype=dtype)

    lora_cfg = LoraConfig(
        r=16,
        lora_alpha=32,
        lora_dropout=0.05,
        bias="none",
        task_type="CAUSAL_LM",
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj"],
    )
    model = get_peft_model(model, lora_cfg)
    model.print_trainable_parameters()

    ds = Dataset.from_list(rows)

    def tok_fn(batch):
        enc = tokenizer(batch["text"], truncation=True, max_length=512, padding="max_length")
        enc["labels"] = enc["input_ids"].copy()
        return enc

    tok_ds = ds.map(tok_fn, batched=True, remove_columns=["text"])

    train_args = TrainingArguments(
        output_dir=args.out_dir,
        max_steps=args.steps_this_block,
        per_device_train_batch_size=2,
        gradient_accumulation_steps=4,
        learning_rate=args.lr,
        fp16=(device == "cuda"),
        logging_steps=10,
        save_steps=args.save_steps,
        save_total_limit=3,
        report_to="none",
    )

    trainer = Trainer(model=model, args=train_args, train_dataset=tok_ds)
    trainer.train(resume_from_checkpoint=latest_ckpt)
    model.save_pretrained(os.path.join(args.out_dir, "adapter_latest"))
    tokenizer.save_pretrained(os.path.join(args.out_dir, "adapter_latest"))
    print(f"✔ Bloque completado y guardado en {args.out_dir}/adapter_latest")
    print("  Siguiente paso para celular: fusionar LoRA y cuantizar a GGUF Q4_K_M con llama.cpp.")


if __name__ == "__main__":
    main()
