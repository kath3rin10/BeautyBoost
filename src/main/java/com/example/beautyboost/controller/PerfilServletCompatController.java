package com.example.beautyboost.controller;

import com.example.beautyboost.entity.Favorito;
import com.example.beautyboost.entity.Usuario;
import com.example.beautyboost.repository.FavoritoRepository;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
public class PerfilServletCompatController {

    private final FavoritoRepository favoritoRepository;

    public PerfilServletCompatController(FavoritoRepository favoritoRepository) {
        this.favoritoRepository = favoritoRepository;
    }

    @PostMapping("/PerfilServlet")
    @Transactional
    public ResponseEntity perfilServlet(
            @RequestParam(name = "action", required = false) String action,
            @RequestParam(name = "productoId", required = false) Integer productoId,
            HttpSession session) {

        Map<String, Object> resp = new HashMap<>();

        if (!"toggleFavorito".equals(action) || productoId == null) {
            resp.put("ok", false);
            resp.put("message", "Accion o productoId no valido.");
            return ResponseEntity.badRequest().body(resp);
        }

        Object attr = session.getAttribute("usuarioLogueado");
        if (!(attr instanceof Usuario usuario) || usuario.getId() == null) {
            resp.put("ok", false);
            resp.put("message", "Debes iniciar sesion para guardar favoritos.");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(resp);
        }

        Integer usuarioId = usuario.getId();
        List<Favorito> todos = favoritoRepository.findAll();
        List<Favorito> favoritosUsuario = new ArrayList<>();
        Favorito existente = null;

        for (Favorito f : todos) {
            if (usuarioId.equals(f.getUsuarioId())) {
                favoritosUsuario.add(f);
                if (productoId.equals(f.getProductoId())) {
                    existente = f;
                }
            }
        }

        boolean ahoraEsFavorito;
        if (existente != null) {
            favoritoRepository.delete(existente);
            favoritosUsuario.remove(existente);
            ahoraEsFavorito = false;
        } else {
            Favorito nuevo = new Favorito();
            nuevo.setUsuarioId(usuarioId);
            nuevo.setProductoId(productoId);
            nuevo.setFechaAgregado(LocalDateTime.now());
            favoritoRepository.save(nuevo);
            favoritosUsuario.add(nuevo);
            ahoraEsFavorito = true;
        }

        resp.put("ok", true);
        resp.put("favorito", ahoraEsFavorito);
        resp.put("total", favoritosUsuario.size());
        return ResponseEntity.ok(resp);
    }
}