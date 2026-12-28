"use client";

import { useState } from "react";
import messages from "@plms/shared/messages";
import { DeleteDialog, Dialog, FormError } from "@/shared/components/dialog";
import { Form, SelectField, TextField } from "@/shared/components/form";
import { card, primaryButton, quietButton } from "@/shared/components/styles";
import { useMutation } from "@/shared/use-mutation";
import {
  CATEGORY_KINDS,
  type Category,
  type CategoryKind,
} from "@plms/shared/finance/types";

const t = messages.categories;

type OpenDialog =
  { kind: "create" } | { kind: "edit" | "delete"; category: Category } | null;

export function CategoryList({ categories }: { categories: Category[] }) {
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const { mutate, pending, error } = useMutation();
  const close = () => setDialog(null);

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        className={`${primaryButton} self-start`}
        onClick={() => setDialog({ kind: "create" })}
      >
        {t.new}
      </button>
      <FormError message={error} />

      <div className="grid items-start gap-6 md:grid-cols-2">
        {CATEGORY_KINDS.map((kind) => {
          const items = categories
            .filter((category) => category.kind === kind)
            .toSorted((a, b) => Number(a.archived) - Number(b.archived));
          return (
            <section key={kind} aria-labelledby={`kind-${kind}`}>
              <h2 id={`kind-${kind}`} className="mb-3 font-bold">
                {t[kind]}
              </h2>
              {items.length === 0 ? (
                <p className={`${card} p-6 text-center text-subtle`}>
                  {t.empty}
                </p>
              ) : (
                <ul className={`${card} divide-y divide-border`}>
                  {items.map((category) => (
                    <li
                      key={category.id}
                      className="flex flex-wrap items-center gap-x-4 px-4 py-2"
                    >
                      <p className="min-w-0 flex-1 basis-28 wrap-anywhere">
                        {category.name}
                        {category.archived && (
                          <span className="text-sm text-subtle">
                            {` · ${messages.common.archived}`}
                          </span>
                        )}
                      </p>
                      <div className="flex flex-wrap">
                        <button
                          type="button"
                          className={quietButton}
                          aria-label={`${messages.common.edit} ${category.name}`}
                          onClick={() => setDialog({ kind: "edit", category })}
                        >
                          {messages.common.edit}
                        </button>
                        <button
                          type="button"
                          className={quietButton}
                          disabled={pending}
                          onClick={() =>
                            mutate({
                              method: "PATCH",
                              path: `/finance/categories/${category.id}`,
                              body: { archived: !category.archived },
                            })
                          }
                        >
                          {category.archived
                            ? messages.common.unarchive
                            : messages.common.archive}
                        </button>
                        <button
                          type="button"
                          className={quietButton}
                          aria-label={`${messages.common.delete} ${category.name}`}
                          onClick={() =>
                            setDialog({ kind: "delete", category })
                          }
                        >
                          {messages.common.delete}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      {(dialog?.kind === "create" || dialog?.kind === "edit") && (
        <CategoryForm
          category={dialog.kind === "edit" ? dialog.category : undefined}
          onClose={close}
        />
      )}
      {dialog?.kind === "delete" && (
        <DeleteDialog
          title={t.deleteTitle}
          body={t.deleteBody}
          conflict={t.conflict}
          path={`/finance/categories/${dialog.category.id}`}
          onClose={close}
        />
      )}
    </div>
  );
}

interface CategoryFormProps {
  category?: Category;
  onClose: () => void;
}

function CategoryForm({ category, onClose }: CategoryFormProps) {
  const [name, setName] = useState(category?.name ?? "");
  const [kind, setKind] = useState<CategoryKind>(category?.kind ?? "expense");
  const [nameError, setNameError] = useState<string>();
  const { mutate, pending, error } = useMutation();

  async function submit() {
    if (!name.trim()) {
      setNameError(messages.errors.required);
      return;
    }
    setNameError(undefined);

    const saved = category
      ? await mutate({
          method: "PATCH",
          path: `/finance/categories/${category.id}`,
          body: { name },
          conflict: t.duplicate,
        })
      : await mutate({
          method: "POST",
          path: "/finance/categories",
          body: { name, kind },
          conflict: t.duplicate,
        });
    if (saved) onClose();
  }

  return (
    <Dialog title={category ? t.editTitle : t.new} onClose={onClose}>
      <Form
        onSubmit={submit}
        onCancel={onClose}
        pending={pending}
        error={error}
      >
        <TextField
          label={t.name}
          value={name}
          onChange={setName}
          error={nameError}
          maxLength={100}
        />
        {!category && (
          <SelectField
            label={t.kind}
            value={kind}
            onChange={setKind}
            options={CATEGORY_KINDS.map((value) => ({
              value,
              label: t[value],
            }))}
          />
        )}
      </Form>
    </Dialog>
  );
}
