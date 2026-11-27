package com.streetcar.api.config;
import com.streetcar.api.entity.Usuario;
import com.streetcar.api.entity.Veiculo;
import com.streetcar.api.repository.UsuarioRepository;
import com.streetcar.api.repository.VeiculoRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.math.BigDecimal;

@Configuration
public class SeedData {
    @Bean CommandLineRunner initializeDemoData(UsuarioRepository users, VeiculoRepository vehicles, PasswordEncoder encoder) {
        return args -> {
            if (!users.existsByEmailIgnoreCase("admin@streetcar.com")) {
                Usuario admin=new Usuario(); admin.setNome("Administrador StreetCar"); admin.setEmail("admin@streetcar.com");
                admin.setTelefone("11999999999"); admin.setSenhaHash(encoder.encode("admin123")); admin.setPerfil("ADMIN"); users.save(admin);
            }
            if (vehicles.count()==0) {
                add(vehicles,"Honda Civic","Sedan",2022,"180.00","https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800","Honda Civic com design moderno, conforto e tecnologia.",5,"Automático","Flex",true);
                add(vehicles,"Toyota Corolla","Sedan",2023,"200.00","https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800","Toyota Corolla confortável e econômico.",5,"Automático","Flex",true);
                add(vehicles,"Volkswagen Gol","Hatch",2021,"120.00","https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?w=800","Compacto e econômico para deslocamentos urbanos.",5,"Manual","Flex",true);
                add(vehicles,"Jeep Compass","SUV",2024,"250.00","https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800","SUV espaçoso e confortável para viagens.",5,"Automático","Flex",true);
            }
        };
    }
    private void add(VeiculoRepository repo,String nome,String cat,int ano,String price,String image,String description,int seats,String transmission,String fuel,boolean ac) {
        Veiculo v=new Veiculo(); v.setNome(nome); v.setCategoria(cat); v.setAno(ano); v.setPrecoDia(new BigDecimal(price)); v.setImagem(image); v.setDescricao(description); v.setDisponivel(true); v.setStatus("DISPONIVEL"); v.setLugares(seats); v.setCambio(transmission); v.setCombustivel(fuel); v.setArCondicionado(ac); repo.save(v);
    }
}
