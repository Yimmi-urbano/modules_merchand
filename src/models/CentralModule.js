const mongoose = require("mongoose");

const ModuleCentralSchema = new mongoose.Schema({
    domain: { type: String, required: true },
    title_module: { type: String, required: true },
    nameId: { type: String, required: true },
    type_module: { type: String, required: true },
    type_active: { type: String, required: true },
    logo: { type: String, required: true },
    description: { type: String, required: true },
    version: { type: String, required: true },
    // Quién puede instalarlo: "free" lo activa el dueño; "paid" solo la plataforma.
    // Sin valor: los medios de pago son gratis y todo lo demás es de pago.
    access: { type: String, enum: ["free", "paid"] }
  
  });

  ModuleCentralSchema.index({ nameId: 1 }, { unique: true });
  
  const Central = mongoose.model("Central_Modules", ModuleCentralSchema);
Central.accessOf = (mod) => mod?.access || (mod?.type_module === "payment_method" ? "free" : "paid");

module.exports = Central;