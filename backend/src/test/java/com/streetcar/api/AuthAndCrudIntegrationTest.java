package com.streetcar.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.UUID;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class AuthAndCrudIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;

    @Test
    void clientCanRegisterAndLogin() throws Exception {
        String email = "cliente-" + UUID.randomUUID() + "@streetcar.test";
        String registration = mapper.writeValueAsString(java.util.Map.of(
                "nome", "Cliente de Teste",
                "email", email,
                "telefone", "11987654321",
                "senha", "senha123"
        ));

        mvc.perform(post("/api/auth/cadastro")
                .contentType(MediaType.APPLICATION_JSON)
                .content(registration))
                .andExpect(status().isCreated());

        String token = login(email, "senha123");
        mvc.perform(get("/api/usuarios/me")
                .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
    }

    @Test
    void onlyAdminCanCreateUpdateAndDeleteVehicles() throws Exception {
        String adminToken = login("admin@streetcar.com", "admin123");
        String clientEmail = "cliente-" + UUID.randomUUID() + "@streetcar.test";
        mvc.perform(post("/api/auth/cadastro")
                .contentType(MediaType.APPLICATION_JSON)
                .content(mapper.writeValueAsString(java.util.Map.of(
                        "nome", "Cliente CRUD", "email", clientEmail,
                        "telefone", "11987654321", "senha", "senha123"))))
                .andExpect(status().isCreated());
        String clientToken = login(clientEmail, "senha123");

        // Map.of aceita no máximo 10 pares chave/valor. O payload do veículo
        // possui 11 campos; Map.ofEntries evita a falha de compilação do teste.
        String vehicle = mapper.writeValueAsString(java.util.Map.ofEntries(
                java.util.Map.entry("nome", "Veículo Teste PI"),
                java.util.Map.entry("categoria", "Sedan"),
                java.util.Map.entry("ano", 2025),
                java.util.Map.entry("precoDia", 199.90),
                java.util.Map.entry("imagem", ""),
                java.util.Map.entry("descricao", "Registro criado pelo teste"),
                java.util.Map.entry("lugares", 5),
                java.util.Map.entry("cambio", "Manual"),
                java.util.Map.entry("combustivel", "Flex"),
                java.util.Map.entry("arCondicionado", true),
                java.util.Map.entry("disponivel", true)
        ));
        MvcResult created = mvc.perform(post("/api/veiculos")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(vehicle))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode response = mapper.readTree(created.getResponse().getContentAsString());
        long vehicleId = response.path("id").asLong();

        mvc.perform(post("/api/veiculos")
                .header("Authorization", "Bearer " + clientToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(vehicle))
                .andExpect(status().isForbidden());

        mvc.perform(put("/api/veiculos/" + vehicleId)
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(mapper.writeValueAsString(java.util.Map.of("precoDia", 210.00))))
                .andExpect(status().isOk());

        mvc.perform(get("/api/veiculos/" + vehicleId)).andExpect(status().isOk());

        mvc.perform(delete("/api/veiculos/" + vehicleId)
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());
    }

    @Test
    void reservationOnlyMarksVehicleReservedAndPaidRentalMarksItRented() throws Exception {
        String email = "fluxo-" + UUID.randomUUID() + "@streetcar.test";
        mvc.perform(post("/api/auth/cadastro")
                .contentType(MediaType.APPLICATION_JSON)
                .content(mapper.writeValueAsString(Map.of(
                        "nome", "Cliente Fluxo", "email", email,
                        "telefone", "11987654321", "senha", "senha123"))))
                .andExpect(status().isCreated());
        String token = login(email, "senha123");

        MvcResult vehiclesResult = mvc.perform(get("/api/veiculos"))
                .andExpect(status().isOk()).andReturn();
        JsonNode vehicles = mapper.readTree(vehiclesResult.getResponse().getContentAsString());
        long vehicleId = vehicles.get(0).path("id").asLong();
        LocalDate start = LocalDate.now().plusDays(200 + java.util.concurrent.ThreadLocalRandom.current().nextInt(1, 500));
        LocalDate end = start.plusDays(3);

        Map<String, Object> item = Map.of(
                "vehicleId", vehicleId,
                "dataInicio", start.toString(),
                "dataFim", end.toString());
        Map<String, Object> reserveOnly = Map.of("tipoContratacao", "RESERVAR", "items", List.of(item));
        MvcResult reservedResult = mvc.perform(post("/api/reservas")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(mapper.writeValueAsString(reserveOnly)))
                .andExpect(status().isCreated()).andReturn();
        JsonNode reserved = mapper.readTree(reservedResult.getResponse().getContentAsString());
        long reservedId = reserved.path("id").asLong();
        org.junit.jupiter.api.Assertions.assertEquals("RESERVADO", reserved.path("status").asText());
        org.junit.jupiter.api.Assertions.assertEquals("RESERVADO", reserved.path("statusVeiculo").asText());

        mvc.perform(get("/api/veiculos/" + vehicleId))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.status").value("RESERVADO"));

        mvc.perform(patch("/api/reservas/" + reservedId + "/cancelar")
                .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mvc.perform(get("/api/veiculos/" + vehicleId))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.status").value("DISPONIVEL"));

        Map<String, Object> rentNow = Map.of("tipoContratacao", "ALUGAR", "items", List.of(item));
        MvcResult rentalResult = mvc.perform(post("/api/reservas")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(mapper.writeValueAsString(rentNow)))
                .andExpect(status().isCreated()).andReturn();
        JsonNode rental = mapper.readTree(rentalResult.getResponse().getContentAsString());
        long rentalId = rental.path("id").asLong();
        org.junit.jupiter.api.Assertions.assertEquals("AGUARDANDO_PAGAMENTO", rental.path("status").asText());

        MvcResult paymentResult = mvc.perform(post("/api/pagamentos/demonstracao")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(mapper.writeValueAsString(Map.of("reservaId", rentalId, "metodoPagamento", "PIX"))))
                .andExpect(status().isCreated()).andReturn();
        JsonNode payment = mapper.readTree(paymentResult.getResponse().getContentAsString());
        org.junit.jupiter.api.Assertions.assertEquals("ALUGADO", payment.path("reservaStatus").asText());
        org.junit.jupiter.api.Assertions.assertEquals("ALUGADO", payment.path("statusVeiculo").asText());
        org.junit.jupiter.api.Assertions.assertTrue(payment.path("demonstracao").asBoolean());
        org.junit.jupiter.api.Assertions.assertFalse(payment.path("cobrancaRealizada").asBoolean());

        mvc.perform(get("/api/veiculos/" + vehicleId))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.status").value("ALUGADO"));
    }

    private String login(String email, String password) throws Exception {
        MvcResult result = mvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(mapper.writeValueAsString(java.util.Map.of("email", email, "senha", password))))
                .andExpect(status().isOk())
                .andReturn();
        return mapper.readTree(result.getResponse().getContentAsString()).path("token").asText();
    }
}
